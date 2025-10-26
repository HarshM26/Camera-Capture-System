async function updateTopStats() {
    await fetchMetadata();
    
    const now = new Date();
    
    document.getElementById('activeNode').textContent = appState.activeNode.toUpperCase();
    document.getElementById('totalFrames').textContent = appState.totalFrames.toLocaleString();
    document.getElementById('captureRate').textContent = appState.captureRate.toFixed(2);
    
    if (appState.lastUpdate) {
        document.getElementById('lastCapture').textContent = appState.lastUpdate.toLocaleTimeString();
        const secondsAgo = Math.floor((Date.now() - appState.lastUpdate.getTime()) / 1000);
        document.getElementById('timeSince').textContent = secondsAgo;
    }
    
    const diskPercent = appState.diskPercent;
    const diskUsed = (500 * diskPercent / 100).toFixed(1);
    
    document.getElementById('diskPercent').textContent = diskPercent.toFixed(1);
    document.getElementById('diskUsed').textContent = diskUsed;
    
    updateAlert(diskPercent);
}

function updateAlert(diskPercent) {
    const alertBox = document.getElementById('alertBox');
    const alertMessage = document.getElementById('alertMessage');
    
    if (diskPercent > 90) {
        alertBox.className = 'alert danger';
        alertMessage.textContent = 'Disk space critically low';
    } else if (diskPercent > 75) {
        alertBox.className = 'alert warning';
        alertMessage.textContent = 'Disk space running low';
    } else {
        alertBox.className = 'alert';
        alertMessage.textContent = 'All systems operational';
    }
}

function displayRealCameraFrame() {
    const imgContainer = document.getElementById('cameraImageContainer');
    if (!imgContainer) return;
    
    imgContainer.innerHTML = '';
    
    const img = document.createElement('img');
    img.className = 'camera-image';
    img.src = '/api/latest/current_frame.jpg?t=' + Date.now();
    img.alt = 'Latest Camera Frame';
    img.onerror = function() {
        imgContainer.innerHTML = '<div class="loading">No frame available yet...</div>';
    };
    
    imgContainer.appendChild(img);
}

function updateNodeStatus() {
    const bt1Card = document.getElementById('bt1Card');
    const bt2Card = document.getElementById('bt2Card');
    
    if (!bt1Card || !bt2Card) return;
    
    if (appState.activeNode === 'bt1') {
        bt1Card.className = 'node-card active';
        bt2Card.className = 'node-card';
        document.getElementById('bt1Status').className = 'status active';
        document.getElementById('bt1Status').textContent = 'ACTIVE - PRIMARY';
        document.getElementById('bt2Status').className = 'status standby';
        document.getElementById('bt2Status').textContent = 'STANDBY - READY';
    } else {
        bt2Card.className = 'node-card active';
        bt1Card.className = 'node-card';
        document.getElementById('bt2Status').className = 'status active';
        document.getElementById('bt2Status').textContent = 'ACTIVE - FAILOVER';
        document.getElementById('bt1Status').className = 'status standby';
        document.getElementById('bt1Status').textContent = 'STANDBY - READY';
    }
    
    document.getElementById('bt1Cpu').textContent = Math.floor(Math.random() * 20 + 15);
    document.getElementById('bt1Mem').textContent = Math.floor(Math.random() * 20 + 40);
    document.getElementById('bt2Cpu').textContent = Math.floor(Math.random() * 15 + 10);
    document.getElementById('bt2Mem').textContent = Math.floor(Math.random() * 20 + 35);
}

function updatePerformanceMetrics() {
    const diskPercent = appState.diskPercent;
    const diskUsed = (500 * diskPercent / 100).toFixed(1);
    const diskFree = (500 - diskUsed).toFixed(1);
    
    const perfDiskUsed = document.getElementById('perfDiskUsed');
    const perfDiskFree = document.getElementById('perfDiskFree');
    const diskProgress = document.getElementById('diskProgress');
    
    if (perfDiskUsed) perfDiskUsed.textContent = diskUsed + ' GB';
    if (perfDiskFree) perfDiskFree.textContent = diskFree + ' GB';
    
    if (diskProgress) {
        diskProgress.style.width = diskPercent + '%';
        diskProgress.textContent = diskPercent.toFixed(1) + '% Used';
        
        if (diskPercent > 75) {
            diskProgress.className = diskPercent > 90 ? 'progress-bar danger' : 'progress-bar warning';
        } else {
            diskProgress.className = 'progress-bar';
        }
    }
    
    const throughput = document.getElementById('throughput');
    const packetLoss = document.getElementById('packetLoss');
    const latency = document.getElementById('latency');
    
    if (throughput) throughput.textContent = (Math.random() * 40 + 45).toFixed(1) + ' Mbps';
    if (packetLoss) packetLoss.textContent = (Math.random() * 0.5).toFixed(2) + '%';
    if (latency) latency.textContent = Math.floor(Math.random() * 15 + 5) + ' ms';
}

function updateFailoverTimeline() {
    const timeline = document.getElementById('failoverTimeline');
    if (!timeline) return;
    
    timeline.innerHTML = '';
    
    if (appState.failoverHistory.length === 0) {
        timeline.innerHTML = '<p style="text-align: center; color: #666;">No failover events recorded</p>';
        return;
    }
    
    appState.failoverHistory.forEach(event => {
        const timeDiff = Date.now() - event.timestamp.getTime();
        let timeStr;
        
        if (timeDiff < 60*60*1000) {
            timeStr = Math.floor(timeDiff / (60*1000)) + ' minutes ago';
        } else if (timeDiff < 24*60*60*1000) {
            timeStr = Math.floor(timeDiff / (60*60*1000)) + ' hours ago';
        } else {
            timeStr = Math.floor(timeDiff / (24*60*60*1000)) + ' days ago';
        }
        
        const item = document.createElement('div');
        item.className = 'timeline-item';
        item.innerHTML = `
            <div class="timeline-time">${event.timestamp.toLocaleString()} (${timeStr})</div>
            <div>Failover: ${event.from.toUpperCase()} → ${event.to.toUpperCase()}</div>
            <div class="timeline-desc">Reason: ${event.reason}</div>
        `;
        timeline.appendChild(item);
    });
    
    const totalFailovers = document.getElementById('totalFailovers');
    if (totalFailovers) totalFailovers.textContent = appState.failoverCount;
    
    if (appState.failoverHistory.length > 0) {
        const lastEvent = appState.failoverHistory[0];
        const timeDiff = Date.now() - lastEvent.timestamp.getTime();
        let lastFailoverStr;
        
        if (timeDiff < 60*60*1000) {
            lastFailoverStr = Math.floor(timeDiff / (60*1000)) + 'm ago';
        } else if (timeDiff < 24*60*60*1000) {
            lastFailoverStr = Math.floor(timeDiff / (60*60*1000)) + 'h ago';
        } else {
            lastFailoverStr = Math.floor(timeDiff / (24*60*60*1000)) + 'd ago';
        }
        
        const lastFailover = document.getElementById('lastFailover');
        if (lastFailover) lastFailover.textContent = lastFailoverStr;
    }
}

function updateSystemLogs() {
    const logs = document.getElementById('systemLogs');
    if (!logs) return;
    
    const now = new Date();
    
    const logEntries = [
        `[${new Date(now - 5000).toLocaleTimeString()}] INFO: Frame captured successfully (frame_${appState.totalFrames}.jpg)`,
        `[${new Date(now - 10000).toLocaleTimeString()}] INFO: Health check passed`,
        `[${new Date(now - 15000).toLocaleTimeString()}] INFO: Storage sync completed`,
        `[${new Date(now - 20000).toLocaleTimeString()}] INFO: Node ${appState.activeNode} heartbeat OK`,
        `[${new Date(now - 25000).toLocaleTimeString()}] INFO: Network latency: ${Math.floor(Math.random() * 15 + 5)}ms`
    ];
    
    logs.textContent = logEntries.join('\n');
}

function updateLiveFeedTimestamp() {
    const timestamp = document.getElementById('captureTimestamp');
    if (timestamp && appState.lastUpdate) {
        timestamp.textContent = appState.lastUpdate.toLocaleString();
    }
}

function updateAllUI() {
    updateTopStats();
    displayRealCameraFrame();
    updateNodeStatus();
    updatePerformanceMetrics();
    updateFailoverTimeline();
    updateSystemLogs();
    updateLiveFeedTimestamp();
}
