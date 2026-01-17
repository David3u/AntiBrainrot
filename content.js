let filters = null;

async function loadFilters() {
    try {
        const response = await fetch(chrome.runtime.getURL('filters.json'));
        filters = await response.json();
        console.log('Anti Brain Rot: Filters loaded', filters);
    } catch (error) {
        console.error('Anti Brain Rot: Failed to load filters', error);
    }
}

function isYouTubeShort() {
    return window.location.pathname.startsWith('/shorts/');
}

function shouldBlockVideo() {
    if (!filters) return false;

    if (filters.blockShorts && isYouTubeShort()) {
        console.log('Anti Brain Rot: Blocking YouTube Short');
        return true;
    }

    const titleElement = document.querySelector('h1.ytd-watch-metadata yt-formatted-string, h1.ytd-video-primary-info-renderer yt-formatted-string');
    const title = titleElement ? titleElement.textContent.toLowerCase() : '';

    const descriptionElement = document.querySelector('ytd-text-inline-expander#description yt-formatted-string, #description yt-formatted-string');
    const description = descriptionElement ? descriptionElement.textContent.toLowerCase() : '';

    const combinedText = title + ' ' + description;

    for (const word of filters.blockedWords) {
        if (combinedText.includes(word.toLowerCase())) {
            console.log(`Anti Brain Rot: Blocking video containing "${word}"`);
            console.log('Title:', title);
            return true;
        }
    }

    return false;
}

function generateMathProblem() {
    const operators = ['\u00d7', '\u00f7'];
    const operator = operators[Math.floor(Math.random() * operators.length)];

    let num1, num2, answer;

    if (operator === '\u00d7') {
        num1 = Math.floor(Math.random() * 12) + 2;
        num2 = Math.floor(Math.random() * 12) + 2;
        answer = num1 * num2;
    } else {
        num2 = Math.floor(Math.random() * 10) + 2;
        answer = Math.floor(Math.random() * 12) + 2;
        num1 = num2 * answer;
    }

    return {
        question: `${num1} ${operator} ${num2}`,
        answer: answer
    };
}

function showMathTrick() {
    const problem = generateMathProblem();

    const pauseVideo = () => {
        const video = document.querySelector('video.html5-main-video') ||
            document.querySelector('video') ||
            document.querySelector('.html5-video-player video');
        if (video) {
            video.pause();
            console.log('Anti Brain Rot: Video paused');
        }
    };

    pauseVideo();
    setTimeout(pauseVideo, 100);

    const overlay = document.createElement('div');
    overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.95);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 999999;
    font-family: Arial, sans-serif;
  `;

    overlay.innerHTML = `
    <div style="background: #1f1f1f; padding: 40px; border-radius: 12px; text-align: center; max-width: 400px; box-shadow: 0 8px 32px rgba(0,0,0,0.5);">
      <div style="font-size: 48px; margin-bottom: 20px;">\ud83e\udde0</div>
      <h2 style="color: #ff6b6b; margin: 0 0 16px 0; font-size: 24px;">Brain Rot Detected!</h2>
      <p style="color: #aaa; margin: 0 0 24px 0; font-size: 14px;">Solve this problem to unlock the page:</p>
      <div style="background: #2a2a2a; padding: 20px; border-radius: 8px; margin-bottom: 24px;">
        <div style="color: white; font-size: 32px; font-weight: bold; margin-bottom: 16px;">${problem.question} = ?</div>
        <input 
          type="number" 
          id="mathAnswer" 
          placeholder="Your answer"
          style="width: 100%; padding: 12px; font-size: 18px; border: 2px solid #444; background: #1a1a1a; color: white; border-radius: 6px; text-align: center; box-sizing: border-box;"
          autofocus
        />
      </div>
      <button 
        id="submitAnswer"
        style="background: #4CAF50; color: white; border: none; padding: 12px 32px; font-size: 16px; border-radius: 6px; cursor: pointer; font-weight: bold; width: 100%;"
      >
        Unlock Page
      </button>
    </div>
  `;

    document.body.appendChild(overlay);

    const input = document.getElementById('mathAnswer');
    const button = document.getElementById('submitAnswer');

    function handleSubmit() {
        const userAnswer = parseInt(input.value);
        const isCorrect = userAnswer === problem.answer;

        overlay.innerHTML = `
      <div style="background: #1f1f1f; padding: 40px; border-radius: 12px; text-align: center; max-width: 400px;">
        <div style="font-size: 64px; margin-bottom: 20px;">${isCorrect ? '\ud83c\udf89' : '\u274c'}</div>
        <h2 style="color: ${isCorrect ? '#4CAF50' : '#ff6b6b'}; margin: 0 0 16px 0; font-size: 24px;">
          ${isCorrect ? 'Correct!' : 'Wrong!'}
        </h2>
        <p style="color: #aaa; margin: 0; font-size: 16px;">
          ${isCorrect ? 'Just kidding... still closing!' : 'Still closing anyway!'}
        </p>
      </div>
    `;

        setTimeout(() => {
            window.close();
            setTimeout(() => {
                window.location.href = 'https://www.youtube.com';
            }, 100);
        }, 2000);
    }

    button.addEventListener('click', handleSubmit);
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSubmit();
        }
    });

    setTimeout(() => input.focus(), 100);
}

function closeTab() {
    showMathTrick();
}

let checkTimeout = null;
let hasBlocked = false;

function debounce(func, delay) {
    return function () {
        clearTimeout(checkTimeout);
        checkTimeout = setTimeout(func, delay);
    };
}

function checkAndBlock() {
    if (hasBlocked) return;

    if (shouldBlockVideo()) {
        hasBlocked = true;
        closeTab();
    }
}

const debouncedCheck = debounce(checkAndBlock, 300);

function observeVideoChanges() {
    const observer = new MutationObserver((mutations) => {
        const relevantChange = mutations.some(mutation => {
            const target = mutation.target;
            return target.matches && (
                target.matches('ytd-watch-metadata, ytd-video-primary-info-renderer') ||
                target.closest('ytd-watch-metadata, ytd-video-primary-info-renderer')
            );
        });

        if (relevantChange) {
            debouncedCheck();
        }
    });

    const waitForContent = setInterval(() => {
        const content = document.querySelector('ytd-app');
        if (content) {
            clearInterval(waitForContent);
            observer.observe(content, {
                childList: true,
                subtree: true
            });
        }
    }, 100);

    setTimeout(checkAndBlock, 500);
}

async function init() {
    await loadFilters();

    hasBlocked = false;

    setTimeout(checkAndBlock, 1000);

    observeVideoChanges();

    let lastUrl = location.href;
    new MutationObserver(() => {
        const url = location.href;
        if (url !== lastUrl) {
            lastUrl = url;
            hasBlocked = false;
            setTimeout(checkAndBlock, 1500);
        }
    }).observe(document.querySelector('ytd-app') || document.body, {
        childList: true,
        subtree: true
    });
}

init();