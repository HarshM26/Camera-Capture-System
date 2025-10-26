const appState = {
    activeNode: 'bt1',
    totalFrames: 0,
    diskPercent: 0,
    captureRate: 1.0,
    failoverCount: 0,
    failoverHistory: [],
    currentPage: 'live-feed',
    lastUpdate: null
};

async function fetchMetadata() {
    try {
        const response = await fetch('/api/latest/metadata.json?t=' + Date.now());
        if (!response.ok) throw new Error('Failed to fetch metadata');
        
        const data = await response.json();
        
        appState.totalFrames = data.total_frames || 0;
        appState.activeNode = data.active_node || 'unknown';
        appState.lastUpdate = new Date(data.timestamp);
        
        const estimatedSize = (appState.totalFrames * 0.0001);
        appState.diskPercent = Math.min((estimatedSize / 500) * 100, 99);
        
        return true;
    } catch (error) {
        console.error('Error fetching metadata:', error);
        return false;
    }
}

function updateState(key, value) {
    appState[key] = value;
}

function getState(key) {
    return appState[key];
}

function getAllState() {
    return appState;
}
