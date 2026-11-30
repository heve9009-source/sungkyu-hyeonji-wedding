const sharp = require('sharp');
const fs = require('fs');

async function testVerticalFilm() {
  const templateImgPath = 'C:/Users/20182468/.gemini/antigravity/brain/f90c6caf-27d7-42ee-85d1-350172920420/.user_uploaded/media_1794535983908.jpg';

  // Extract horizontal film 1 from template
  // Outer box: x: 242..571 (w: 330), y: 355..657 (h: 303)
  const film1Crop = await sharp(templateImgPath)
    .extract({ left: 242, top: 355, width: 329, height: 302 })
    .toBuffer();

  // If we rotate it 90 degrees or -90 degrees:
  // Dimensions become: width 302, height 329!
  // Inner window becomes: width 210, height 298 (vertical 2:3 ratio!)
  const film1Rotated = await sharp(film1Crop)
    .rotate(90)
    .toBuffer();

  await sharp(film1Rotated)
    .toFile('C:/Users/20182468/.gemini/antigravity/brain/f90c6caf-27d7-42ee-85d1-350172920420/scratch/vertical_film1_test.png');

  console.log('Saved vertical_film1_test.png');
}

testVerticalFilm().catch(console.error);
