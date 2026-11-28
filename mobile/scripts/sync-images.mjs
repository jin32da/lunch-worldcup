import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..');
const webImgDir = path.join(rootDir, 'img');
const rnImgDir = path.join(rootDir, 'mobile', 'assets', 'img');
const mapFile = path.join(rootDir, 'mobile', 'src', 'data', 'menuImages.ts');

fs.mkdirSync(webImgDir, { recursive: true });
fs.mkdirSync(rnImgDir, { recursive: true });

const files = fs
  .readdirSync(webImgDir)
  .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
  .sort((a, b) => a.localeCompare(b, 'ko'));

for (const file of files) {
  fs.copyFileSync(path.join(webImgDir, file), path.join(rnImgDir, file));
}

const entries = files.map((file) => {
  const name = path.basename(file, path.extname(file));
  return `  ${JSON.stringify(name)}: require(${JSON.stringify(`../../assets/img/${file}`)}),`;
});

const content = `import { ImageSourcePropType } from 'react-native';

/**
 * 메뉴 일러스트 정적 매핑 테이블.
 * img/ 폴더에 이미지를 추가한 뒤 \`node mobile/scripts/sync-images.mjs\`를 실행하면
 * mobile/assets/img/ 복사 및 이 파일이 자동으로 갱신됩니다.
 */
export const MENU_IMAGES: Record<string, ImageSourcePropType> = {
${entries.join('\n')}
};
`;

fs.writeFileSync(mapFile, content, 'utf8');
console.log(`Synced ${files.length} menu images to mobile/assets/img/ and updated menuImages.ts`);
