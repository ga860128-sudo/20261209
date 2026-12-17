(() => {
  const startedAtByQuestion = new Map();
  const seenStatements = new Set();
  const attachedFrames = new WeakSet();
  let answerNumber = 0;

  function getVerbId(statement) {
    return statement && statement.verb && statement.verb.id
      ? statement.verb.id
      : '';
  }

  function getObjectId(statement) {
    return statement && statement.object && statement.object.id
      ? statement.object.id
      : '';
  }

  function getElapsedMs(duration) {
    if (typeof duration !== 'string') return null;

    const match = duration.match(
      /^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/
    );
    if (!match) return null;

    const days = Number(match[1] || 0);
    const hours = Number(match[2] || 0);
    const minutes = Number(match[3] || 0);
    const seconds = Number(match[4] || 0);
    return Math.round((((days * 24 + hours) * 60 + minutes) * 60 + seconds) * 1000);
  }

  function getCorrectness(result) {
    if (typeof result.success === 'boolean') return result.success;

    const score = result.score;
    if (score && typeof score.raw === 'number' && typeof score.max === 'number') {
      return score.raw >= score.max;
    }

    return null;
  }

  function handleXAPI(event) {
    const statement = event && event.data && event.data.statement;
    if (!statement) return;

    const verbId = getVerbId(statement);
    const objectId = getObjectId(statement);

    if (verbId.endsWith('/interacted')) {
      if (objectId) startedAtByQuestion.set(objectId, Date.now());
      return;
    }

    if (!verbId.endsWith('/answered') || !statement.result) return;

    const isCorrect = getCorrectness(statement.result);
    if (isCorrect === null) return;

    if (statement.id && seenStatements.has(statement.id)) return;
    if (statement.id) seenStatements.add(statement.id);

    answerNumber += 1;
    const statedDuration = getElapsedMs(statement.result.duration);
    const startedAt = objectId ? startedAtByQuestion.get(objectId) : null;
    const elapsedMs = statedDuration !== null
      ? statedDuration
      : startedAt
        ? Math.max(0, Date.now() - startedAt)
        : null;

    if (objectId) startedAtByQuestion.delete(objectId);

    window.dispatchEvent(new CustomEvent('h5p-answer', {
      detail: {
        number: answerNumber,
        correct: isCorrect,
        elapsedMs,
        answeredAt: statement.timestamp || new Date().toISOString()
      }
    }));
  }

  function waitForDispatcher(iframe) {
    return new Promise((resolve, reject) => {
      let attempts = 0;
      const interval = window.setInterval(() => {
        const h5pWindow = iframe.contentWindow;
        const dispatcher = h5pWindow && h5pWindow.H5P && h5pWindow.H5P.externalDispatcher;

        if (dispatcher) {
          window.clearInterval(interval);
          resolve(dispatcher);
          return;
        }

        attempts += 1;
        if (attempts >= 200) {
          window.clearInterval(interval);
          reject(new Error('等待 H5P externalDispatcher 逾時。'));
        }
      }, 50);
    });
  }

  function attachToIframe(iframe) {
    if (!iframe || attachedFrames.has(iframe)) return;
    attachedFrames.add(iframe);

    waitForDispatcher(iframe).then((dispatcher) => {
      dispatcher.on('xAPI', handleXAPI);
    }).catch((error) => {
      console.error('設定 H5P 作答監聽失敗：', error);
    });
  }

  window.addEventListener('h5p-instance-ready', (event) => {
    attachToIframe(event.detail && event.detail.iframe);
  });

  if (window.h5pReady) {
    window.h5pReady.then(attachToIframe).catch((error) => {
      console.error('設定 H5P 作答監聽失敗：', error);
    });
  } else {
    console.error('H5P 尚未初始化，無法接收作答資料。');
  }
})();
