import { Alert } from 'react-native';
import * as Contacts from 'expo-contacts';

export interface PickedContact {
  contactId: string;
  name: string;
  phone?: string;
}

/**
 * Opens the native contact picker after ensuring Contacts permission.
 * Returns null if permission is denied or the user cancels.
 */
export async function pickContactFriend(): Promise<PickedContact | null> {
  const { status } = await Contacts.requestPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert(
      'Contacts permission needed',
      'Allow contacts access in Settings to pick friends from your address book.'
    );
    return null;
  }

  const picked = await Contacts.Contact.presentPicker();
  if (!picked) return null;

  const [fullName, phones] = await Promise.all([
    picked.getFullName().catch(() => ''),
    picked.getPhones().catch(() => []),
  ]);

  const phone = phones.find((p) => p.number?.trim())?.number?.trim();
  const name = fullName.trim() || phone || 'Friend';

  return {
    contactId: picked.id,
    name,
    phone,
  };
}

/**
 * Loads device contacts with full name and primary phone number.
 * Requests Contacts permission if not yet granted.
 */
export async function loadDeviceContacts(
  requestIfNeeded = false
): Promise<{ granted: boolean; contacts: PickedContact[] }> {
  const current = await Contacts.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted' && requestIfNeeded) {
    const req = await Contacts.requestPermissionsAsync();
    status = req.status;
  }
  if (status !== 'granted') {
    return { granted: false, contacts: [] };
  }

  const rows = await Contacts.Contact.getAllDetails(
    [Contacts.ContactField.FULL_NAME, Contacts.ContactField.PHONES],
    { sortOrder: Contacts.ContactsSortOrder.GivenName }
  );

  const contacts: PickedContact[] = [];
  for (const row of rows) {
    const phone = row.phones?.find((p) => p.number?.trim())?.number?.trim();
    const name = row.fullName?.trim() || phone;
    if (!name) continue;
    contacts.push({
      contactId: row.id,
      name,
      phone,
    });
  }

  return { granted: true, contacts };
}
