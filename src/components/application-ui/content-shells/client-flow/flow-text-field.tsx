import { FormLabel, Stack, TextField, type TextFieldProps } from '@mui/material';
import { useId } from 'react';

export default function FlowTextField({
  label,
  required,
  id,
  InputLabelProps,
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  return (
    <Stack
      spacing={0.5}
      sx={{ minWidth: 0 }}
    >
      {label && (
        <FormLabel
          htmlFor={fieldId}
          required={required}
          disabled={props.disabled}
          sx={{ typography: 'body2', '& .MuiFormLabel-asterisk': { color: 'primary.main' } }}
        >
          {label}
        </FormLabel>
      )}
      <TextField
        {...props}
        id={fieldId}
        required={required}
        fullWidth
      />
    </Stack>
  );
}
