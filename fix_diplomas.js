const fs = require('fs');
const { PDFDocument } = require('pdf-lib');

const mapping = [
  289, 291, 287, 294, 295, 297, 288, 290, 293, 296, 292, 202, 217, 206, 211, 207,
  215, 205, 218, 210, 209, 214, 201, 212, 400, 323, 216, 203, 213, 238, 241, 230,
  240, 228, 247, 246, 234, 233, 223, 225, 229, 244, 227, 245, 243, 222, 224, 226,
  220, 236, 242, 248, 221, 237, 219, 239, 232, 231, 235, 260, 271, 273, 261, 267,
  253, 263, 257, 265, 274, 258, 275, 256, 262, 268, 251, 272, 259, 320, 252, 254,
  266, 250, 264, 255, 270, 277, 285, 280, 276, 284, 279, 283, 281, 278, 286, 282,
  318, 315, 317, 316, 314, 312, 311, 319, 313, 306, 298, 307, 310, 303, 309, 301,
  299, 305, 304, 302, 308
];

async function fixDiplomas() {
  const diplomasPdfBytes = fs.readFileSync('DIPLOMAS SAN GIL RACE MTB 2026.pdf');
  const dummyDoc = await PDFDocument.load(diplomasPdfBytes);
  const totalPages = dummyDoc.getPageCount();

  if (!fs.existsSync('public/diplomas_fixed')) fs.mkdirSync('public/diplomas_fixed');

  for (let i = 0; i < totalPages; i++) {
    // Load fresh copy of the whole doc
    const singleDoc = await PDFDocument.load(diplomasPdfBytes);
    
    // Remove all pages except 'i'
    // We must remove from the end to not mess up indices
    for (let j = totalPages - 1; j >= 0; j--) {
      if (j !== i) {
        singleDoc.removePage(j);
      }
    }

    const pdfBytes = await singleDoc.save();
    const placa = mapping[i] ? String(mapping[i]) : `unknown_${i}`;
    fs.writeFileSync(`public/diplomas_fixed/${placa}.pdf`, pdfBytes);
    console.log(`Saved fixed diploma for ${placa}`);
  }
}

fixDiplomas().catch(console.error);
