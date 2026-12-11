// The bundled typefaces, both SIL OFL 1.1: IM FELL English Roman for captions (fonts/OFL.txt)
// and EB Garamond for the watch face (fonts/OFL-EBGaramond.txt), whose figures are full-height
// and evenly weighted where IM FELL's old-style figures are not.
import { fileURLToPath } from 'node:url';

export const FONT_FILE = fileURLToPath(new URL('../../fonts/IMFeENrm28P.ttf', import.meta.url));
export const FONT_FAMILY = 'IM FELL English';
export const FACE_FONT_FILE = fileURLToPath(new URL('../../fonts/EBGaramond-VF.ttf', import.meta.url));
export const FACE_FONT_FAMILY = 'EB Garamond';
export const FONT_FILES = [FONT_FILE, FACE_FONT_FILE];
