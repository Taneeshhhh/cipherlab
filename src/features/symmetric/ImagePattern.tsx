import { useState } from 'react';
import { decodeHex } from '../../crypto/aes';
import { encryptAesMode } from '../../crypto/aesModes';

const sample = `${import.meta.env.BASE_URL}ecb-pattern.png`;
const demoKey = decodeHex('2b7e151628aed2a6abf7158809cf4f3c', 'Demo key');

function renderImage(context: CanvasRenderingContext2D, bytes: Uint8Array) {
  const { width, height } = context.canvas;
  const pixels = context.createImageData(width, height);
  for (let i = 0; i < width * height; i++) {
    pixels.data.set([bytes[i], bytes[i], bytes[i], 255], i * 4);
  }
  context.putImageData(pixels, 0, 0);
  return context.canvas.toDataURL('image/png');
}

export function ImagePattern() {
  const [comparison, setComparison] = useState<{ ecb: string; cbc: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function compare() {
    setError('');
    setPending(true);
    try {
      const image = new Image();
      image.src = sample;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('Canvas rendering is unavailable.');
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
      const plaintext = Uint8Array.from({ length: canvas.width * canvas.height }, (_, i) => data[i * 4]);
      const [ecb, cbc] = await Promise.all([
        encryptAesMode('ECB', { key: demoKey, plaintext, parameter: new Uint8Array(), aad: new Uint8Array() }),
        encryptAesMode('CBC', { key: demoKey, plaintext, parameter: globalThis.crypto.getRandomValues(new Uint8Array(16)), aad: new Uint8Array() }),
      ]);
      setComparison({
        ecb: renderImage(context, ecb.ciphertext),
        cbc: renderImage(context, cbc.ciphertext.subarray(0, plaintext.length)),
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The image comparison could not finish.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mode-image-lesson" aria-labelledby="mode-image-title">
      <h2 className="lab-section-title" id="mode-image-title">When the pattern survives</h2>
      <p className="lab-note">This bundled grayscale lock is built from repeated pixel blocks. Encrypt its pixel bytes and draw the ciphertext back as shades of gray. The CBC pane displays the bytes that fit the image, leaving the extra padding block outside the picture.</p>
      <div className="lab-actions">
        <button type="button" className="lab-button lab-button--quiet" disabled={pending} onClick={() => void compare()}>
          {pending ? 'Encrypting image…' : 'Compare image encryption'}
        </button>
      </div>
      {error && <p className="lab-error" role="alert">{error}</p>}
      <div className="mode-images">
        <figure><img src={sample} width={160} height={112} alt="A grayscale padlock built from rectangular areas of solid pixels" /><figcaption>Plaintext pixels</figcaption></figure>
        {comparison && (
          <>
            <figure><img src={comparison.ecb} width={160} height={112} alt="ECB ciphertext pixels with the padlock outline still visible" /><figcaption>ECB ciphertext · repeated blocks remain visible</figcaption></figure>
            <figure><img src={comparison.cbc} width={160} height={112} alt="CBC ciphertext pixels with no recognizable padlock outline" /><figcaption>CBC ciphertext · chaining obscures the pattern</figcaption></figure>
          </>
        )}
      </div>
    </section>
  );
}
