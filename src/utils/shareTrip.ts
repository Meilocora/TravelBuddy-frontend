import { Linking, Platform, Share } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

/**
 * Sharing a journey or stage: as a WhatsApp message, or as a PDF that is
 * saved or handed to another app. The content comes from `tripShare.ts`.
 */

// A4 at 72 PPI, the unit expo-print uses
const A4 = { width: 595, height: 842 };

/**
 * Opens WhatsApp with the text as a new message; the user picks the chat.
 * Without WhatsApp the system share sheet opens instead.
 */
export async function shareTextViaWhatsApp(text: string): Promise<void> {
  try {
    await Linking.openURL(`whatsapp://send?text=${encodeURIComponent(text)}`);
  } catch {
    await Share.share({ message: text });
  }
}

/** Prints the HTML to a PDF in the cache, named `fileName`. */
export async function createPdf(html: string, fileName: string): Promise<File> {
  const { uri } = await Print.printToFileAsync({ html, ...A4 });
  const printed = new File(uri);
  // expo-print picks a random name; the file name is what the receiver sees
  const named = new File(Paths.cache, fileName);
  if (named.exists) {
    named.delete();
  }
  await printed.move(named);
  return named;
}

/** Hands the PDF to another app (WhatsApp, mail, Drive ...) via the share sheet. */
export async function sharePdf(pdf: File, title: string): Promise<void> {
  await Sharing.shareAsync(pdf.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: title,
  });
}

export type SaveResult = 'saved' | 'cancelled';

/**
 * Saves the PDF in a folder the user picks (e.g. Downloads).
 *
 * Android asks for the folder with its own picker, which also grants the
 * app access to it; iOS has no such picker, there the share sheet offers
 * "Save to Files".
 */
export async function savePdf(pdf: File, title: string): Promise<SaveResult> {
  if (Platform.OS !== 'android') {
    await sharePdf(pdf, title);
    return 'saved';
  }

  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    // Closing the picker without choosing a folder
    return 'cancelled';
  }
  const target = folder.createFile(pdf.name, 'application/pdf');
  await target.write(await pdf.bytes());
  return 'saved';
}
