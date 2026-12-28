'use client';

import {
  onboardingService,
  type OnboardingDocumentKind,
  type OnboardingFileKind,
} from '@/services/onboarding.service';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Billing, Deal } from './model';

type Params = {
  page: number;
  query: string;
  area: string;
  filter: string;
  view: string;
  from?: string;
  to?: string;
};
const message = (error: unknown) =>
  isAxiosError(error)
    ? String(error.response?.data?.message || error.response?.data?.error || error.message)
    : error instanceof Error
      ? error.message
      : 'No se pudo completar la operación';
const merge = (record: Deal, patch: Partial<Deal>) => ({ ...record, ...patch });
const nonempty = (value: object) => Object.keys(value).length > 0;
const versionConflict = (error: unknown) =>
  isAxiosError(error) &&
  error.response?.status === 409 &&
  (!error.response.data?.error || error.response.data.error === 'VERSION_CONFLICT');
function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function useOnboarding(params: Params) {
  const invalidRange = Boolean(params.from && params.to && params.from > params.to);
  const cache = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const [record, setRecord] = useState<Deal | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(false);
  const current = useRef<Deal | null>(null),
    pending = useRef<Partial<Deal>>({}),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    flight = useRef<Promise<boolean> | null>(null),
    busyRef = useRef(false),
    conflicted = useRef(false),
    urls = useRef(new Map<string, string>()),
    mounted = useRef(true);
  const list = useQuery({
    queryKey: ['onboarding', 'cases', params],
    queryFn: () =>
      onboardingService.list({
        page: params.page + 1,
        limit: 25,
        q: params.query,
        area: params.area === 'Todos' ? undefined : params.area,
        status: params.filter === 'Todos' ? undefined : params.filter,
        from: params.from || undefined,
        to: params.to || undefined,
      }),
    enabled:
      !invalidRange && !['Historial', 'Reporte de campañas', 'Facturas'].includes(params.view),
  });
  const detail = useQuery({
    queryKey: ['onboarding', 'case', selected],
    queryFn: () => onboardingService.detail(selected!),
    enabled: Boolean(selected),
    refetchOnWindowFocus: false,
  });
  const summary = useQuery({
    queryKey: ['onboarding', 'summary'],
    queryFn: onboardingService.summary,
  });
  const config = useQuery({
    queryKey: ['onboarding', 'config'],
    queryFn: onboardingService.config,
    staleTime: 60000,
  });
  const notifications = useQuery({
    queryKey: ['onboarding', 'notifications'],
    queryFn: onboardingService.notices,
    refetchInterval: 30000,
  });
  const activity = useQuery({
    queryKey: ['onboarding', 'activity', params.page, params.query],
    queryFn: () =>
      onboardingService.activity({ page: params.page + 1, limit: 25, q: params.query }),
    enabled: params.view === 'Historial',
  });
  const reports = useQuery({
    queryKey: ['onboarding', 'reports'],
    queryFn: onboardingService.reports,
    enabled: params.view === 'Reporte de campañas',
  });
  const deliveries = useQuery({
    queryKey: ['onboarding', 'deliveries', selected],
    queryFn: () => onboardingService.deliveries(selected!),
    enabled: Boolean(selected),
    refetchInterval: 15000,
  });
  useEffect(() => {
    if (selected && deliveries.data?.some((job) => job.state === 'sent'))
      void cache.invalidateQueries({ queryKey: ['onboarding', 'case', selected] });
  }, [deliveries.data, selected, cache]);
  const invalidate = () => {
    for (const key of [
      'cases',
      'summary',
      'notifications',
      'reports',
      'activity',
      'deliveries',
      'invoices',
    ])
      void cache.invalidateQueries({ queryKey: ['onboarding', key] });
  };
  const install = useCallback(
    (server: Deal) => {
      if (!mounted.current) return;
      const next = merge(
        {
          ...server,
          photos: server.photos.map((p) => ({ ...p, src: urls.current.get(p.id) || '' })),
        },
        pending.current
      );
      current.current = next;
      setRecord(next);
      cache.setQueryData(['onboarding', 'case', server.id], server);
      for (const photo of server.photos) {
        if (urls.current.has(photo.id)) continue;
        void onboardingService
          .file(server.id, photo.id)
          .then((blob) => {
            if (!mounted.current || current.current?.id !== server.id) return;
            const src = URL.createObjectURL(blob);
            const old = urls.current.get(photo.id);
            if (old) URL.revokeObjectURL(old);
            urls.current.set(photo.id, src);
            const active = current.current;
            if (!active) return;
            const updated = {
              ...active,
              photos: active.photos.map((p) => (p.id === photo.id ? { ...p, src } : p)),
            };
            current.current = updated;
            setRecord(updated);
          })
          .catch((e) => {
            if (mounted.current) setError(message(e));
          });
      }
    },
    [cache]
  );
  useEffect(() => {
    const data = detail.data;
    if (
      data &&
      data.id === selected &&
      !nonempty(pending.current) &&
      !flight.current &&
      (!current.current ||
        data.id !== current.current.id ||
        data.version >= current.current.version)
    )
      install(data);
  }, [detail.data, selected, install]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current) clearTimeout(timer.current);
      for (const src of urls.current.values()) URL.revokeObjectURL(src);
    };
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const leave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', leave);
    return () => window.removeEventListener('beforeunload', leave);
  }, [dirty]);

  async function flush(): Promise<boolean> {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (conflicted.current) return false;
    if (flight.current) {
      const ok = await flight.current;
      if (!ok) return false;
      return nonempty(pending.current) ? flush() : true;
    }
    if (!current.current || !nonempty(pending.current)) return true;
    const before = current.current,
      patch = pending.current;
    pending.current = {};
    setSaving(true);
    const payload = { ...patch };
    if (payload.installation) {
      payload.installation = { ...payload.installation };
      delete (payload.installation as Partial<Deal['installation']>).status;
      delete (payload.installation as Partial<Deal['installation']>).notified;
    }
    if (payload.campaignPlan) {
      payload.campaignPlan = { ...payload.campaignPlan };
      delete (payload.campaignPlan as Partial<Deal['campaignPlan']>).notified;
    }
    const promise = onboardingService
      .patch(before.id, before.version, payload)
      .then((server) => {
        install(server);
        setError('');
        setDirty(nonempty(pending.current));
        invalidate();
        return true;
      })
      .catch((e) => {
        pending.current = { ...patch, ...pending.current };
        setDirty(true);
        setError(message(e));
        if (versionConflict(e)) {
          conflicted.current = true;
          setConflict(true);
        }
        return false;
      })
      .finally(() => {
        flight.current = null;
        if (mounted.current) setSaving(false);
      });
    flight.current = promise;
    const ok = await promise;
    return ok && nonempty(pending.current) ? flush() : ok;
  }
  function queue(patch: Partial<Deal>) {
    if (!current.current || !nonempty(patch)) return;
    pending.current = { ...pending.current, ...patch };
    current.current = merge(current.current, patch);
    setRecord(current.current);
    setDirty(true);
    setError('');
    if (timer.current) clearTimeout(timer.current);
    if (!conflicted.current)
      timer.current = setTimeout(() => {
        void flush();
      }, 1000);
  }
  async function run(operation: (d: Deal) => Promise<{ data: Deal } | Deal>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      if (!(await flush())) return;
      const d = current.current;
      if (!d) return;
      const result = await operation(d);
      const server = 'data' in result ? result.data : result;
      install(server);
      invalidate();
    } catch (e) {
      setError(message(e));
      if (versionConflict(e)) {
        conflicted.current = true;
        setConflict(true);
      }
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  async function action(name: string, reason = '') {
    await run((d) => onboardingService.action(d.id, d.version, name, reason));
    return current.current;
  }
  function update(input: Partial<Deal>) {
    const before = current.current;
    if (!before) return;
    const patch = { ...input };
    let command = '';
    delete patch.history;
    delete patch.step;
    delete patch.sent;
    delete patch.installed;
    delete patch.invoice;
    delete patch.started;
    delete patch.signedFile;
    delete patch.photos;
    delete patch.billing;
    if (input.installation) {
      const { status, notified, ...editable } = input.installation;
      patch.installation = { ...before.installation, ...editable };
      if (status === 'Programada' && before.installation.status !== 'Programada')
        command = 'schedule_installation';
      if (notified && !before.installation.notified) command = 'notify_installation';
    }
    if (Object.hasOwn(input, 'installed'))
      command =
        before.installation.status === 'Instalada' && input.installed
          ? 'confirm_differences'
          : 'complete_installation';
    if (input.campaignPlan) {
      const { notified, ...editable } = input.campaignPlan;
      patch.campaignPlan = { ...before.campaignPlan, ...editable };
      if (notified && !before.campaignPlan.notified) command = 'notify_campaign';
    }
    if (input.started) command = 'start_campaigns';
    if (input.step === 7) command = 'close';
    queue(patch);
    if (input.photos) {
      const removed = before.photos.filter((p) => !input.photos!.some((x) => x.id === p.id));
      if (removed.length)
        void run(async (d) => {
          let next = d;
          for (const p of removed)
            next = await onboardingService.removePhoto(next.id, next.version, p.id);
          return next;
        });
    }
    if (command) void action(command);
  }
  async function open(id: string | null) {
    if (busyRef.current || !(await flush())) return false;
    pending.current = {};
    current.current = null;
    setRecord(null);
    setSelected(id);
    setError('');
    setConflict(false);
    conflicted.current = false;
    if (id)
      void onboardingService
        .markRead(id)
        .then(() => cache.invalidateQueries({ queryKey: ['onboarding', 'notifications'] }))
        .catch(() => {});
    return true;
  }
  async function create() {
    if (busyRef.current || !(await flush())) return;
    setBusy(true);
    busyRef.current = true;
    try {
      const result = await onboardingService.create();
      setSelected(result.data.id);
      install(result.data);
      invalidate();
      setNotice('Cotización creada. Los cambios se guardan automáticamente.');
    } catch (e) {
      setError(message(e));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  async function discardAndReload() {
    if (!selected) return;
    pending.current = {};
    conflicted.current = false;
    setConflict(false);
    setDirty(false);
    try {
      install(await onboardingService.detail(selected));
      setError('');
    } catch (e) {
      setError(message(e));
    }
  }
  async function upload(file: File, kind: OnboardingFileKind) {
    await run(async (d) => {
      const server = await onboardingService.upload(d.id, d.version, file, kind);
      if (kind === 'photo') {
        const p = server.photos.at(-1);
        if (p) urls.current.set(p.id, URL.createObjectURL(file));
      }
      return server;
    });
  }
  async function downloadFile(id: string, name: string) {
    if (!current.current) return;
    try {
      download(await onboardingService.file(current.current.id, id), name);
    } catch (e) {
      setError(message(e));
    }
  }
  async function downloadDocument(kind: OnboardingDocumentKind) {
    await run(async (d) => {
      const result = await onboardingService.document(d.id, d.version, kind);
      install(result.data);
      if (result.fileId) {
        const f = result.data.attachments?.find((x) => x.id === result.fileId);
        download(await onboardingService.file(d.id, result.fileId), f?.name || `${d.number}.pdf`);
      }
      return result;
    });
  }
  async function email(kind: 'proposal' | 'campaign') {
    await run(async (d) => {
      const result = await onboardingService.email(d.id, d.version, kind);
      setNotice('Correo registrado en la cola de envío. Puedes consultar su estado.');
      return result;
    });
  }
  return {
    selected,
    record,
    records: list.data?.data || [],
    total: list.data?.total || 0,
    summary: summary.data,
    config: config.data,
    notices: notifications.data || [],
    activity: activity.data,
    reports: reports.data || [],
    deliveries: deliveries.data || [],
    loading: list.isPending && !invalidRange,
    detailLoading: Boolean(selected) && detail.isPending,
    reportLoading: reports.isPending,
    activityLoading: activity.isPending,
    error:
      error ||
      (invalidRange ? 'La fecha desde no puede ser posterior a la fecha hasta.' : '') ||
      (detail.error
        ? message(detail.error)
        : list.error && !['Facturas', 'Historial', 'Reporte de campañas'].includes(params.view)
          ? message(list.error)
          : activity.error && params.view === 'Historial'
            ? message(activity.error)
            : reports.error && params.view === 'Reporte de campañas'
              ? message(reports.error)
              : ''),
    notice,
    setNotice,
    setError,
    saving,
    dirty,
    busy,
    conflict,
    flush,
    update,
    action,
    open,
    create,
    discardAndReload,
    upload,
    downloadFile,
    downloadDocument,
    generateInvoice: async (billing: Billing, requestId: string) => {
      let generated = false;
      await run(async (d) => {
        const result = await onboardingService.generateInvoice(d.id, d.version, billing, requestId);
        install(result.data);
        generated = true;
        void cache.invalidateQueries({ queryKey: ['onboarding', 'invoices'] });
        setNotice('Borrador guardado. Puedes consultarlo en Facturas.');
        if (result.fileId) {
          const file = result.data.attachments?.find((row) => row.id === result.fileId);
          await downloadFile(result.fileId, file?.name || `${billing.number}-borrador.pdf`);
        }
        return result;
      });
      return generated;
    },
    email,
    refresh: () => cache.invalidateQueries({ queryKey: ['onboarding'] }),
    syncAudience: () => run((d) => onboardingService.syncAudience(d.id, d.version)),
    syncCampaign: (id: string) => run((d) => onboardingService.syncCampaign(d.id, d.version, id)),
    sendSignature: () => run((d) => onboardingService.sendSignature(d.id, d.version)),
    syncSignature: () => run((d) => onboardingService.syncSignature(d.id, d.version)),
    linkStore: (id: string) => run((d) => onboardingService.linkStore(d.id, d.version, id)),
    createStore: (id: string) => run((d) => onboardingService.createStore(d.id, d.version, id)),
    publishPrices: () =>
      run(async (d) => {
        if (config.data) {
          try {
            await onboardingService.publishPrices(config.data.priceVersion, d.priceList);
          } catch (error) {
            void cache.invalidateQueries({ queryKey: ['onboarding', 'config'] });
            throw new Error(message(error));
          }
          void cache.invalidateQueries({ queryKey: ['onboarding', 'config'] });
          setNotice('Lista publicada. Las cotizaciones existentes conservan sus precios.');
        }
        return d;
      }),
  };
}
