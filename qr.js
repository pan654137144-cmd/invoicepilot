// Lightweight pure-JS ISO/IEC 18004 QR Code encoder (Byte mode, Level M, Versions 1-6)
// Zero external dependencies — renders scannable vector-sharp QR onto any <canvas>.
(function (global) {
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) {
    EXP[i] = x;
    EXP[i + 255] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  function gfMul(a, b) {
    return a && b ? EXP[LOG[a] + LOG[b]] : 0;
  }
  function rsGenPoly(deg) {
    let p = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(p.length + 1).fill(0);
      for (let j = 0; j < p.length; j++) {
        next[j] ^= p[j];
        next[j + 1] ^= gfMul(p[j], EXP[i]);
      }
      p = next;
    }
    return p;
  }
  function rsEncode(data, ecLen) {
    const gen = rsGenPoly(ecLen);
    const out = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ out[0];
      out.copyWithin(0, 1);
      out[ecLen - 1] = 0;
      if (factor) {
        for (let j = 0; j < ecLen; j++) {
          out[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return out;
  }

  // Version specs for EC Level M: [version, totalDataBytes, ecBytesPerBlock, blocks, alignPositions]
  const SPECS = [
    null,
    [1, 16, 10, 1, []],
    [2, 28, 16, 1, [6, 18]],
    [3, 44, 26, 1, [6, 22]],
    [4, 64, 18, 2, [6, 26]],
    [5, 86, 24, 2, [6, 30]],
    [6, 108, 16, 4, [6, 34]],
  ];

  function encodeQR(text) {
    const bytes = new TextEncoder().encode(text);
    let ver = 1;
    while (ver < SPECS.length && bytes.length + 2 > SPECS[ver][1]) ver++;
    if (ver >= SPECS.length) return null;

    const [, totalData, ecPerBlock, numBlocks, align] = SPECS[ver];
    const size = ver * 4 + 17;

    // Build bit stream: Mode 0100 (Byte) + 8-bit length + bytes + terminator + pad
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(4, 4);
    pushBits(bytes.length, 8);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    const maxBits = totalData * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const padBytes = [0xec, 0x11];
    let pi = 0;
    while (bits.length < maxBits) {
      pushBits(padBytes[pi % 2], 8);
      pi++;
    }

    const dataBytes = new Uint8Array(totalData);
    for (let i = 0; i < totalData; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
      dataBytes[i] = b;
    }

    // Split into blocks & interleave
    const blockLen = Math.floor(totalData / numBlocks);
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < numBlocks; b++) {
      const slice = dataBytes.subarray(b * blockLen, (b + 1) * blockLen);
      dataBlocks.push(slice);
      ecBlocks.push(rsEncode(slice, ecPerBlock));
    }

    const finalBits = [];
    for (let i = 0; i < blockLen; i++) {
      for (let b = 0; b < numBlocks; b++) {
        for (let k = 7; k >= 0; k--) finalBits.push((dataBlocks[b][i] >> k) & 1);
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) {
        for (let k = 7; k >= 0; k--) finalBits.push((ecBlocks[b][i] >> k) & 1);
      }
    }

    const mod = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    function setFunc(r, c, v) {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        mod[r][c] = v ? 1 : 0;
        isFunc[r][c] = 1;
      }
    }

    function drawFinder(r, c) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const on =
            dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setFunc(r + dr, c + dc, on);
        }
      }
    }
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }
    setFunc(size - 8, 8, 1);

    // Alignment patterns
    for (let i = 0; i < align.length; i++) {
      for (let j = 0; j < align.length; j++) {
        const ar = align[i], ac = align[j];
        if ((ar < 9 && ac < 9) || (ar < 9 && ac > size - 10) || (ar > size - 10 && ac < 9)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            setFunc(ar + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
          }
        }
      }
    }

    // Reserve format info areas
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        isFunc[8][i] = 1;
        isFunc[i][8] = 1;
      }
      if (i < 8) {
        isFunc[8][size - 1 - i] = 1;
        isFunc[size - 1 - i][8] = 1;
      }
    }

    // Place data bits (mask 0: (r + c) % 2 === 0)
    let bi = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        const up = (((right + 1) >> 1) & 1) === 0;
        const r = up ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (!isFunc[r][c]) {
            const bit = bi < finalBits.length ? finalBits[bi++] : 0;
            mod[r][c] = bit ^ ((r + c) % 2 === 0 ? 1 : 0);
          }
        }
      }
    }

    // Format bits for EC Level M (00) + Mask 0 (000) -> 00000 -> BCH + XOR 0x5412 = 0x5412 (21522)
    // Exact format string for M + mask 0: 101010000010010 (MSB to LSB)
    const fmtBits = 0b101010000010010;
    for (let i = 0; i < 15; i++) {
      const bit = (fmtBits >> (14 - i)) & 1;
      // Top-left
      if (i < 6) mod[8][i] = bit;
      else if (i < 8) mod[8][i + 1] = bit;
      else if (i === 8) mod[7][8] = bit;
      else mod[14 - i][8] = bit;
      // Bottom-left & Top-right
      if (i < 7) mod[size - 1 - i][8] = bit;
      else mod[8][size - 15 + i] = bit;
    }

    return { size, mod };
  }

  function renderQRToCanvas(canvas, text, fg = '#111827', bg = '#ffffff') {
    if (!canvas || !text) return false;
    const qr = encodeQR(text);
    if (!qr) return false;
    const quiet = 2;
    const total = qr.size + quiet * 2;
    const scale = Math.max(3, Math.floor(canvas.width / total));
    const dim = total * scale;
    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = fg;
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.mod[r][c] === 1) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
    return true;
  }

  global.InvoiceQR = { encodeQR, renderQRToCanvas };
})(typeof window !== 'undefined' ? window : globalThis);
