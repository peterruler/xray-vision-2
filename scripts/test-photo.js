/* Test: Erkennt MoveNet das Foto (Auszug) als Körper? Lädt das Foto wie
   die App (jpeg-js via decodeJpeg) und gibt die Key Points aus. */
const fs = require('fs');
const tf = require('@tensorflow/tfjs');
require('@tensorflow/tfjs-backend-cpu');
const { load: loadMoveNet } = require('@tensorflow-models/pose-detection/dist/movenet/detector');
const { SINGLEPOSE_LIGHTNING } = require('@tensorflow-models/pose-detection/dist/movenet/constants');
const { decodeJpeg } = require('@tensorflow/tfjs-react-native/dist/decode_image');

const PHOTO = process.argv[2] || '/home/peterstroessler/Desktop/xray-snapshot-1798225801759.jpg';

async function main() {
  await tf.setBackend('cpu');
  await tf.ready();

  const modelJson = JSON.parse(fs.readFileSync('assets/models/movenet-lightning/movenet-lightning.json', 'utf8'));
  const bin = fs.readFileSync('assets/models/movenet-lightning/movenet-lightning.bin');
  const weightData = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);
  const handler = {
    load: async () => {
      const a = { ...modelJson };
      a.weightSpecs = modelJson.weightsManifest[0].weights;
      delete a.weightsManifest;
      a.weightData = weightData;
      return a;
    },
  };
  const detector = await loadMoveNet({ modelType: SINGLEPOSE_LIGHTNING, modelUrl: handler });

  const jpeg = fs.readFileSync(PHOTO);
  const input = decodeJpeg(new Uint8Array(jpeg), 3);
  console.log('input tensor:', input.shape, input.dtype);
  const poses = await detector.estimatePoses(input);
  console.log('poses:', poses.length);
  if (poses.length > 0) {
    for (const k of poses[0].keypoints) {
      if (k.score > 0.3) console.log(`  ${k.name}: (${k.x.toFixed(0)}, ${k.y.toFixed(0)}) score=${k.score.toFixed(2)}`);
    }
  }
  input.dispose();
  await detector.dispose();
}

main().catch((e) => { console.error('FAILED:', e); process.exit(1); });
