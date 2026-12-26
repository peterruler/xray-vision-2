/* Temporary verification script: loads the bundled MoveNet model in Node and
   runs a fake inference through the exact code path the app uses
   (@tensorflow-models/pose-detection/dist/movenet + IOHandler). */
const fs = require('fs');
const path = require('path');

const tf = require('@tensorflow/tfjs');
require('@tensorflow/tfjs-backend-cpu');
const { load: loadMoveNet } = require('@tensorflow-models/pose-detection/dist/movenet/detector');
const { SINGLEPOSE_LIGHTNING } = require('@tensorflow-models/pose-detection/dist/movenet/constants');

const MODEL_DIR = path.join(__dirname, '..', 'assets', 'models', 'movenet-lightning');

async function main() {
  await tf.setBackend('cpu');
  await tf.ready();
  console.log('backend:', tf.getBackend());

  const modelJson = JSON.parse(
    fs.readFileSync(path.join(MODEL_DIR, 'movenet-lightning.json'), 'utf8')
  );
  const bin = fs.readFileSync(path.join(MODEL_DIR, 'movenet-lightning.bin'));
  const weightData = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);

  // Mimics bundleResourceIO() from @tensorflow/tfjs-react-native:
  // flat artifacts = modelJson + weightSpecs + weightData
  const handler = {
    load: async () => {
      const artifacts = { ...modelJson };
      artifacts.weightSpecs = modelJson.weightsManifest[0].weights;
      delete artifacts.weightsManifest;
      artifacts.weightData = weightData;
      return artifacts;
    },
  };

  const t0 = Date.now();
  const detector = await loadMoveNet({
    modelType: SINGLEPOSE_LIGHTNING,
    modelUrl: handler,
  });
  console.log('detector created in', Date.now() - t0, 'ms');

  // Same shape as decodeJpeg output: int32 [height, width, 3]
  const intInput = tf.randomUniform([640, 480, 3], 0, 255).toInt();
  const t1 = Date.now();
  const poses = await detector.estimatePoses(intInput);
  console.log('estimatePoses(int32, 640x480) in', Date.now() - t1, 'ms; poses:', poses.length);
  if (poses.length > 0) {
    console.log('keypoints:', poses[0].keypoints.length);
    console.log('sample kps:', JSON.stringify(poses[0].keypoints.slice(0, 2)));
    const xs = poses[0].keypoints.map((k) => k.x);
    const ys = poses[0].keypoints.map((k) => k.y);
    console.log('x range:', Math.min(...xs).toFixed(1), '-', Math.max(...xs).toFixed(1), '(image width 480)');
    console.log('y range:', Math.min(...ys).toFixed(1), '-', Math.max(...ys).toFixed(1), '(image height 640)');
  }
  intInput.dispose();

  // Second call to measure steady-state inference time
  const intInput2 = tf.randomUniform([640, 480, 3], 0, 255).toInt();
  const t2 = Date.now();
  await detector.estimatePoses(intInput2);
  console.log('steady-state inference:', Date.now() - t2, 'ms');
  intInput2.dispose();

  await detector.dispose();
  console.log('VERIFICATION OK');
}

main().catch((e) => {
  console.error('VERIFICATION FAILED:', e);
  process.exit(1);
});
