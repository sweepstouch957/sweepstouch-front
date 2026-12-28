'use client';

import { linktreeUrl } from 'src/utils/sweepstouch-urls';
import { SECTION_TITLE } from './constants';
import { CardActions, DataRow, TextCell, type SectionProps } from './form-fields';
import { InfoRow, ProfileCard, RowLink, Rows } from './profile-card';

const SOCIAL_LINKS = [
  { key: 'website', label: 'Sitio web', placeholder: 'tu-tienda.com' },
  { key: 'facebook', label: 'Facebook', placeholder: 'facebook.com/tu-tienda' },
  { key: 'instagram', label: 'Instagram', placeholder: 'instagram.com/tu-tienda' },
] as const;

/** Enlaces públicos: lo que la tienda le enseña a su cliente. */
export default function PublicLinksSection({ saved, editing, actions }: SectionProps) {
  const linktree = linktreeUrl(saved.slug);

  return (
    <ProfileCard
      title={SECTION_TITLE.enlaces}
      hint="Lo que ve el cliente de la tienda."
      action={<CardActions {...actions} />}
    >
      <Rows>
        {/* El linktree no se escribe: sale del identificador de la tienda. */}
        <InfoRow
          label="Linktree"
          help={editing ? 'Se arma solo con el identificador de la tienda.' : undefined}
          empty="La tienda no tiene identificador"
        >
          {linktree ? <RowLink href={linktree} /> : undefined}
        </InfoRow>
        {SOCIAL_LINKS.map(({ key, label, placeholder }) => (
          <DataRow
            key={key}
            editing={editing}
            label={label}
            input={
              <TextCell
                name={`socialLinks.${key}`}
                placeholder={placeholder}
              />
            }
          >
            {saved.socialLinks[key] ? <RowLink href={saved.socialLinks[key]} /> : undefined}
          </DataRow>
        ))}
      </Rows>
    </ProfileCard>
  );
}
