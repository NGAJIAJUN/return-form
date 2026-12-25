// 在手机里读照片上的 Order ID。照片不会离开手机。
var ocrWorker = null;

function findOrderIds(text) {
  var found = [];
  text.split('\n').forEach(function (line) {
    // TikTok：18 位数字，中间可能被读成有空格
    (line.replace(/(\d)\s+(?=\d)/g, '$1').match(/\d+/g) || []).forEach(function (m) {
      if (m.length === 18 && m[0] === '5') found.push(m);
    });
  });
  return found.filter(function (v, i) { return found.indexOf(v) === i; });
}

async function photoToCanvas(file, longSide) {
  var url = URL.createObjectURL(file);
  try {
    var img = new Image();
    img.src = url;
    await img.decode();
    var k = Math.min(1, longSide / Math.max(img.naturalWidth, img.naturalHeight));
    var c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function readOrderIds(file) {
  if (!ocrWorker) {
    var dir = new URL('ocr/', location.href).href;
    ocrWorker = await Tesseract.createWorker('eng', 1, { workerPath: dir + 'worker.min.js', corePath: dir, langPath: dir });
    await ocrWorker.setParameters({ tessedit_pageseg_mode: '11' });
  }
  // 大小不同时读到的结果会不同，读不到就换一个大小再试
  for (var size of [2000, 1300, 3000]) {
    var r = await ocrWorker.recognize(await photoToCanvas(file, size));
    var ids = findOrderIds(r.data.text);
    if (ids.length) return ids;
  }
  return [];
}
