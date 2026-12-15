"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";

// Six boxes for a one-time code. Pasting the whole code and the phone's SMS autofill both work
// (autoComplete="one-time-code"); onComplete fires as soon as the sixth digit is in.
export function CodeInput({
    id,
    value,
    onChange,
    onComplete,
    disabled,
    invalid,
}: {
    id: string;
    value: string;
    onChange: (value: string) => void;
    onComplete?: (value: string) => void;
    disabled?: boolean;
    invalid?: boolean;
}) {
    return (
        <InputOTP
            id={id}
            maxLength={6}
            pattern={REGEXP_ONLY_DIGITS}
            inputMode="numeric"
            autoComplete="one-time-code"
            value={value}
            onChange={onChange}
            onComplete={onComplete}
            disabled={disabled}
            aria-invalid={invalid}
        >
            <InputOTPGroup>
                <InputOTPSlot index={0} className="size-11 text-lg" />
                <InputOTPSlot index={1} className="size-11 text-lg" />
                <InputOTPSlot index={2} className="size-11 text-lg" />
            </InputOTPGroup>
            <InputOTPSeparator />
            <InputOTPGroup>
                <InputOTPSlot index={3} className="size-11 text-lg" />
                <InputOTPSlot index={4} className="size-11 text-lg" />
                <InputOTPSlot index={5} className="size-11 text-lg" />
            </InputOTPGroup>
        </InputOTP>
    );
}
