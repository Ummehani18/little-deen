import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * A simple parent PIN that keeps young children out of the Parent Dashboard.
 *
 * This is a gate against accidental access, not account security. The PIN is stored on this
 * device only, as a salted hash rather than as digits. It does not replace Google sign-in and it
 * is not sent anywhere.
 */
export const PIN_LENGTH = 4;

type StoredPin = { salt: string; hash: string };

const pinKey = (ownerKey: string) => `little-deen:parent-pin:v1:${ownerKey}`;

/** FNV-1a, run twice with different seeds. Enough to avoid keeping the digits in plain text. */
function hashPin(pin: string, salt: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  const text = `${salt}:${pin}`;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x01000193) >>> 0;
    b = Math.imul(b ^ text.charCodeAt(text.length - 1 - i), 0x85ebca6b) >>> 0;
  }
  return `${a.toString(16)}${b.toString(16)}`;
}

export function isValidPin(pin: string): boolean {
  return new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin);
}

async function readStored(ownerKey: string): Promise<StoredPin | null> {
  const serialized = await AsyncStorage.getItem(pinKey(ownerKey));
  if (!serialized) return null;
  try {
    const value: unknown = JSON.parse(serialized);
    if (
      typeof value === 'object' &&
      value !== null &&
      typeof (value as StoredPin).salt === 'string' &&
      typeof (value as StoredPin).hash === 'string'
    ) {
      return value as StoredPin;
    }
  } catch {
    // Treated as no PIN below.
  }
  return null;
}

export async function hasParentPin(ownerKey: string): Promise<boolean> {
  return (await readStored(ownerKey)) !== null;
}

export async function setParentPin(ownerKey: string, pin: string): Promise<void> {
  if (!isValidPin(pin)) throw new Error(`The PIN must be ${PIN_LENGTH} digits.`);
  const salt = Math.random().toString(36).slice(2, 12);
  await AsyncStorage.setItem(pinKey(ownerKey), JSON.stringify({ salt, hash: hashPin(pin, salt) }));
}

export async function verifyParentPin(ownerKey: string, pin: string): Promise<boolean> {
  const stored = await readStored(ownerKey);
  return stored !== null && isValidPin(pin) && hashPin(pin, stored.salt) === stored.hash;
}

export async function clearParentPin(ownerKey: string): Promise<void> {
  await AsyncStorage.removeItem(pinKey(ownerKey));
}
