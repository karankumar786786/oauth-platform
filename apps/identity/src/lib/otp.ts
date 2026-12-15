import { randomInt, timingSafeEqual } from "node:crypto";
import { ERROR_CODES, OTP_MAX_ATTEMPTS, OTP_TTL_MS } from "@oauth/constants";
import { badRequest, sha256 } from "@oauth/shared";
import { OneTimeCode, type OtpPurpose } from "../models/OneTimeCode";

function hashCode(userId: string, purpose: OtpPurpose, code: string): string {
    // userId + purpose in the hash: a code for one user/purpose can't match another's row
    return sha256(`${userId}:${purpose}:${code}`);
}

// Creates (or replaces) the user's code for this purpose and returns the plain code to send
export async function issueCode(userId: string, purpose: OtpPurpose, target: string): Promise<string> {
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    await OneTimeCode.findOneAndUpdate(
        { userId, purpose },
        {
            $set: {
                target,
                codeHash: hashCode(userId, purpose, code),
                attempts: 0,
                expiresAt: new Date(Date.now() + OTP_TTL_MS),
            },
        },
        { upsert: true },
    );
    return code;
}

// Checks a code. Correct → the code is used up and its target returned.
// Wrong → counts the attempt; after OTP_MAX_ATTEMPTS the code is destroyed.
export async function consumeCode(userId: string, purpose: OtpPurpose, code: string): Promise<{ target: string }> {
    const row = await OneTimeCode.findOne({ userId, purpose, expiresAt: { $gt: new Date() } }).lean();
    if (!row) {
        throw badRequest("This code has expired. Request a new one.", { code: ERROR_CODES.INVALID_CODE });
    }

    const expected = Buffer.from(row.codeHash);
    const actual = Buffer.from(hashCode(userId, purpose, code));
    if (expected.length === actual.length && timingSafeEqual(expected, actual)) {
        await OneTimeCode.deleteOne({ _id: row._id });
        return { target: row.target };
    }

    const attempts = row.attempts + 1;
    if (attempts >= OTP_MAX_ATTEMPTS) {
        await OneTimeCode.deleteOne({ _id: row._id });
        throw badRequest("Too many wrong codes. Request a new one.", { code: ERROR_CODES.INVALID_CODE });
    }
    await OneTimeCode.updateOne({ _id: row._id }, { $set: { attempts } });
    const left = OTP_MAX_ATTEMPTS - attempts;
    throw badRequest(`That code isn't right. ${left} ${left === 1 ? "try" : "tries"} left.`, {
        code: ERROR_CODES.INVALID_CODE,
    });
}
