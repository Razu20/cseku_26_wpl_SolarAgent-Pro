'use client';
import { LocaleElement as L } from '../i18n/LocaleProvider';


import { useId, useState, type ComponentPropsWithoutRef } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';

type PasswordInputProps = Omit<ComponentPropsWithoutRef<'input'>, 'type'> & {
  visibilityLabel?: string;
};

export function PasswordInput({ id, visibilityLabel = 'password', disabled, ...props }: PasswordInputProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const [visible, setVisible] = useState(false);
  const action = `${visible ? 'Hide' : 'Show'} ${visibilityLabel}`;

  return <L as="span" className="password-input-control">
    <L as="input" {...props} id={inputId} type={visible ? 'text' : 'password'} disabled={disabled} />
    <L as="button" type="button" className="password-visibility-toggle" onClick={() => setVisible(current => !current)} aria-label={action} aria-controls={inputId} aria-pressed={visible} title={action} disabled={disabled}>
      {visible ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
    </L>
  </L>;
}
