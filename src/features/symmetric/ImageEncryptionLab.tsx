import { useEffect, useRef, useState } from 'react';
import { FigureCaption } from '../../components/ui/FigureCaption';
import { AES_BLOCK_BYTES } from '../../crypto/aes';
import { bytesToHex } from '../../crypto/hashing';
import {
  compareImageEncryption, countRepeatedPixelBlocks, maximumImageHeight, maximumImageWidth,
} from '../../crypto/imageComparison';
import { LearningNotes } from '../learning/LearningNotes';
import type { LearningContent } from '../learning/content';
import './image-encryption.css';

const sample = `${import.meta.env.BASE_URL}ecb-pattern.png`;
const fileTypes = ['image/png', 'image/jpeg', 'image/webp'];
const maximumFileBytes = 4 * 1024 * 1024;
const alternateModes = ['CBC', 'CTR', 'GCM'] as const;
const modeDetails = {
  CBC: { parameter: 'IV (hex)', explanation: 'CBC combines each pixel block with the prior ciphertext block. The IV starts the first block.' },
  CTR: { parameter: 'Initial counter (hex)', explanation: 'CTR mixes each pixel block with a different keystream block derived from its counter.' },
  GCM: { parameter: 'Nonce (hex)', explanation: 'GCM uses a counter-mode stream and authenticates the ciphertext with a separate tag.' },
};

type Raster = { width: number; height: number; bytes: Uint8Array; source: 'Bundled padlock' | 'Local image' };
type Comparison = Awaited<ReturnType<typeof compareImageEncryption>>;

const notes = {
  Intuition: {
    paragraphs: ['Think of a pixel as a number for a shade of gray. Encrypt those numbers, then draw the result using the same dimensions. When ECB encrypts equal groups of pixels, it gives them equal ciphertext blocks and can preserve visible structure.'],
    terminology: [{ term: 'Pixel block', definition: 'Sixteen consecutive grayscale bytes in row order, which need not form a square on the screen.' }],
  },
  Mathematics: {
    paragraphs: ['AES takes 16-byte blocks. ECB applies the same permutation independently to each block. CBC first XORs with the IV or the previous ciphertext. CTR and GCM XOR pixels with a generated keystream.'],
    examples: [{ title: 'Read a pair of matching blocks', prompt: 'Load the bundled padlock, then move the pixel block slider. Compare the repeated-block counts with what you can see in the images.', inputs: { Source: 'Bundled padlock', Comparison: 'ECB and CBC' } }],
  },
  Research: {
    paragraphs: ['Each mode gets an independently generated local AES-128 key on each comparison. CBC uses a fresh random IV. CTR and GCM use fresh random prefixes or nonces. ECB runs only as a teaching baseline. CBC and CTR alone provide confidentiality without authentication. GCM adds authentication when the nonce is unique per key and the tag is checked.'],
    references: [
      { title: 'NIST SP 800-38A · confidentiality modes', href: 'https://csrc.nist.gov/pubs/sp/800/38/a/final' },
      { title: 'NIST SP 800-38D · authenticated encryption with GCM', href: 'https://csrc.nist.gov/pubs/sp/800/38/d/final' },
    ],
  },
} satisfies LearningContent;

async function readRaster(file?: File): Promise<Raster> {
  if (file && (!fileTypes.includes(file.type) || file.size > maximumFileBytes)) {
    throw new Error('Choose a PNG, JPEG, or WebP image no larger than 4 MiB.');
  }
  const url = file ? URL.createObjectURL(file) : sample;
  try {
    const image = new Image();
    image.src = url;
    try { await image.decode(); } catch { throw new Error('This image could not be decoded. Choose another image.'); }
    if (image.naturalWidth * image.naturalHeight > 16_000_000) {
      throw new Error('Choose an image with no more than 16 million source pixels.');
    }
    const scale = Math.min(1, maximumImageWidth / image.naturalWidth, maximumImageHeight / image.naturalHeight);
    const width = Math.max(1, Math.floor(image.naturalWidth * scale));
    const height = Math.max(1, Math.floor(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Canvas rendering is unavailable.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    const { data } = context.getImageData(0, 0, width, height);
    const bytes = Uint8Array.from({ length: width * height }, (_, index) => {
      const i = index * 4;
      return (77 * data[i] + 150 * data[i + 1] + 29 * data[i + 2] + 128) >> 8;
    });
    return { width, height, bytes, source: file ? 'Local image' : 'Bundled padlock' };
  } finally {
    if (file) URL.revokeObjectURL(url);
  }
}

function PixelCanvas({ width, height, bytes, label }: { width: number; height: number; bytes: Uint8Array; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    const pixels = context.createImageData(width, height);
    bytes.forEach((value, index) => {
      const offset = index * 4;
      pixels.data[offset] = value;
      pixels.data[offset + 1] = value;
      pixels.data[offset + 2] = value;
      pixels.data[offset + 3] = 255;
    });
    context.putImageData(pixels, 0, 0);
  }, [width, height, bytes]);

  return <canvas ref={canvas} width={width} height={height} role="img" aria-label={label} />;
}

export default function ImageEncryptionLab() {
  const [raster, setRaster] = useState<Raster>();
  const [comparison, setComparison] = useState<Comparison>();
  const [mode, setMode] = useState<(typeof alternateModes)[number]>('CBC');
  const [block, setBlock] = useState(1);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const current = comparison?.[mode];
  const width = raster?.width ?? maximumImageWidth;
  const height = raster?.height ?? maximumImageHeight;

  async function run(file?: File, useCurrent = false) {
    setPending(true);
    setError('');
    try {
      const source = useCurrent && raster ? raster : await readRaster(file);
      const encrypted = await compareImageEncryption(source.bytes);
      setRaster(source);
      setComparison(encrypted);
      setBlock(1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The comparison could not finish.');
    } finally {
      setPending(false);
    }
  }

  function loadExample() {
    if (fileInput.current) fileInput.current.value = '';
    setMode('CBC');
    void run();
  }

  return (
    <article className="site-width lab-page image-encryption-lab">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/symmetric">Symmetric cryptography</a>
        <h1>Image encryption comparisons</h1>
        <p className="lab-deck">Treat an image as a strip of pixel bytes. Compare what an observer can still see when AES encrypts those bytes in different ways.</p>
      </header>
      <section className="image-encryption-exhibit" aria-labelledby="pixel-comparison-title">
        <div>
          <h2 className="lab-section-title" id="pixel-comparison-title">What survives encryption?</h2>
          <p className="lab-note">Load the padlock or choose a local image, then compare ECB with a second mode. The browser processes only a grayscale copy, and the source file stays on your device.</p>
        </div>
        <div className="image-encryption-controls">
          <div className="lab-actions">
            <button className="lab-button" type="button" onClick={loadExample} disabled={pending}>Load example</button>
            <button className="lab-button lab-button--quiet" type="button" onClick={() => void run(undefined, true)} disabled={pending}>Compare image encryption</button>
          </div>
          <label className="lab-field">Ciphertext mode
            <select value={mode} onChange={(event) => setMode(event.currentTarget.value as typeof mode)}>
              {alternateModes.map((modeName) => <option key={modeName} value={modeName}>{modeName}</option>)}
            </select>
          </label>
          <label className="lab-field">Choose a local image
            <input ref={fileInput} type="file" accept={fileTypes.join(',')} disabled={pending} onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (file) void run(file);
            }} />
          </label>
        </div>
        <p className="lab-note" role="status">{pending ? 'Encrypting image…' : error
          ? (comparison ? 'Showing the last successful comparison.' : 'Choose another image or load the example.')
          : comparison ? `Comparison ready. ${raster?.source} · ${width} × ${height} grayscale pixels.`
            : 'The bundled padlock is ready to load.'}</p>
        {error && <p className="lab-error" role="alert">{error}</p>}
        <div className="image-encryption-plates">
          <figure>
            <div className="image-encryption-plate">
              {raster ? <PixelCanvas width={width} height={height} bytes={raster.bytes} label="Plaintext pixels" />
                : <img src={sample} width={maximumImageWidth} height={maximumImageHeight} alt="Plaintext pixels" />}
            </div>
            <FigureCaption number={1}><strong>Plaintext pixels</strong><span>{raster ? `${countRepeatedPixelBlocks(raster.bytes)} repeated blocks` : 'Bundled padlock'}</span></FigureCaption>
          </figure>
          <figure>
            <div className="image-encryption-plate">
              {comparison ? <PixelCanvas width={width} height={height} bytes={comparison.ECB.pixels} label="ECB ciphertext pixels" /> : <span>Awaiting comparison</span>}
            </div>
            <FigureCaption number={2}><strong>ECB ciphertext</strong><span>{comparison ? `${comparison.ECB.repeatedBlocks} repeated blocks` : 'Independent blocks'}</span></FigureCaption>
          </figure>
          <figure>
            <div className="image-encryption-plate">
              {current ? <PixelCanvas width={width} height={height} bytes={current.pixels} label={`${mode} ciphertext pixels`} /> : <span>Awaiting comparison</span>}
            </div>
            <FigureCaption number={3}><strong>{mode} ciphertext</strong><span>{current ? `${current.repeatedBlocks} repeated blocks` : 'Comparison mode'}</span></FigureCaption>
          </figure>
        </div>
        <p className="lab-note">{modeDetails[mode].explanation} The counts cover complete 16-byte blocks visible in each raster. A block is counted as repeated each time it appears after its first occurrence.</p>
        {raster && comparison && current && <div className="image-encryption-inspector">
          <div className="lab-field">
            <label htmlFor="image-pixel-block">Pixel block {block}</label>
            <input id="image-pixel-block" aria-label="Pixel block" type="range" min={1}
              max={Math.ceil(raster.bytes.length / AES_BLOCK_BYTES)} value={block}
              onChange={(event) => setBlock(event.currentTarget.valueAsNumber)} />
          </div>
          <dl>
            {([
              ['Input pixels (hex)', raster.bytes],
              ['ECB ciphertext (hex)', comparison.ECB.pixels],
              [`${mode} ciphertext (hex)`, current.pixels],
            ] as const).map(([label, bytes]) => <div key={label}>
              <dt>{label}</dt><dd><code>{bytesToHex(bytes.subarray((block - 1) * AES_BLOCK_BYTES, block * AES_BLOCK_BYTES))}</code></dd>
            </div>)}
            <div><dt>{modeDetails[mode].parameter}</dt><dd><code>{bytesToHex(current.parameter)}</code></dd></div>
            <div><dt>{mode} ciphertext length</dt><dd>{current.byteCount} bytes</dd></div>
            {current.tag && <div><dt>Authentication tag (hex)</dt><dd><code>{bytesToHex(current.tag)}</code></dd></div>}
          </dl>
        </div>}
        <p className="lab-note">The display maps ciphertext bytes onto pixels. ECB extends a partial final block with zeros for this exhibit. CBC adds PKCS#7 padding. The figure crops any extra bytes to fit the raster, and the GCM tag stays separate. A rendered figure is unsuitable as an encrypted file or as a test of security.</p>
      </section>
      <LearningNotes content={notes} />
    </article>
  );
}
