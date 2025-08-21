/**
 * Device Fingerprinting and Duplicate User Detection
 * Collects comprehensive device, network, and behavioral data
 */

export interface DeviceFingerprint {
  // Network & Location
  ipAddress: string;
  userAgent: string;
  acceptLanguage: string;
  timezone: string;
  
  // Device Properties
  screenResolution: string;
  colorDepth: number;
  pixelRatio: number;
  platform: string;
  cookiesEnabled: boolean;
  doNotTrack: boolean;
  
  // Browser Fingerprinting
  canvasFingerprint: string;
  webglFingerprint: string;
  audioFingerprint: string;
  fontsAvailable: string[];
  pluginsInstalled: string[];
  
  // Network Connection
  connectionType?: string;
  downlink?: number;
  effectiveType?: string;
  
  // Behavioral Data
  typingPattern?: any;
  mouseMovement?: any;
  sessionDuration: number;
  
  // Registration Context
  registrationHour: number;
  referrerSource: string;
}

export class FingerprintCollector {
  private startTime: number;
  private keystrokes: Array<{key: string, timestamp: number, duration: number}> = [];
  private mouseEvents: Array<{x: number, y: number, timestamp: number, type: string}> = [];

  constructor() {
    this.startTime = Date.now();
    this.setupBehaviorTracking();
  }

  private setupBehaviorTracking() {
    // Track typing patterns
    document.addEventListener('keydown', (e) => {
      const keydownTime = Date.now();
      const keyupHandler = () => {
        const duration = Date.now() - keydownTime;
        this.keystrokes.push({
          key: e.key.length === 1 ? 'char' : e.key, // Anonymize actual characters
          timestamp: keydownTime - this.startTime,
          duration
        });
        document.removeEventListener('keyup', keyupHandler);
      };
      document.addEventListener('keyup', keyupHandler);
    });

    // Track mouse movement patterns
    let mouseTimer: NodeJS.Timeout;
    document.addEventListener('mousemove', (e) => {
      clearTimeout(mouseTimer);
      mouseTimer = setTimeout(() => {
        this.mouseEvents.push({
          x: Math.round(e.clientX / 10) * 10, // Reduce precision for privacy
          y: Math.round(e.clientY / 10) * 10,
          timestamp: Date.now() - this.startTime,
          type: 'move'
        });
      }, 100); // Throttle to every 100ms
    });

    // Track clicks
    document.addEventListener('click', (e) => {
      this.mouseEvents.push({
        x: Math.round(e.clientX / 10) * 10,
        y: Math.round(e.clientY / 10) * 10,
        timestamp: Date.now() - this.startTime,
        type: 'click'
      });
    });
  }

  private async getCanvasFingerprint(): Promise<string> {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    canvas.width = 200;
    canvas.height = 50;
    
    // Draw distinctive pattern
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillStyle = '#f60';
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = '#069';
    ctx.fillText('Device🔍2025', 2, 15);
    ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
    ctx.fillText('Fingerprint', 4, 17);

    return canvas.toDataURL();
  }

  private async getWebGLFingerprint(): Promise<string> {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return '';

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (!debugInfo) return '';

    const vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);
    const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
    
    return `${vendor}|${renderer}`;
  }

  private async getAudioFingerprint(): Promise<string> {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const analyser = audioContext.createAnalyser();
      const gainNode = audioContext.createGain();
      const scriptProcessor = audioContext.createScriptProcessor(4096, 1, 1);

      gainNode.gain.value = 0;
      oscillator.type = 'triangle';
      oscillator.connect(analyser);
      analyser.connect(scriptProcessor);
      scriptProcessor.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.start(0);

      const frequencyData = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(frequencyData);
      
      oscillator.stop();
      audioContext.close();
      
      return Array.from(frequencyData.slice(0, 30)).join(',');
    } catch {
      return '';
    }
  }

  private getAvailableFonts(): string[] {
    const testFonts = [
      'Arial', 'Arial Black', 'Calibri', 'Cambria', 'Georgia', 'Helvetica',
      'Impact', 'Times New Roman', 'Trebuchet MS', 'Verdana', 'Tahoma',
      'Courier New', 'Comic Sans MS', 'Palatino', 'Garamond', 'Bookman',
      'Avant Garde', 'Franklin Gothic Medium', 'Arial Narrow'
    ];

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return [];

    const baseFonts = ['monospace', 'sans-serif', 'serif'];
    const testString = 'mmmmmmmmmmlli';
    const testSize = '72px';
    const baselines: {[key: string]: number} = {};

    // Get baseline measurements
    for (const baseFont of baseFonts) {
      ctx.font = `${testSize} ${baseFont}`;
      baselines[baseFont] = ctx.measureText(testString).width;
    }

    const availableFonts: string[] = [];

    for (const testFont of testFonts) {
      let detected = false;
      for (const baseFont of baseFonts) {
        ctx.font = `${testSize} ${testFont}, ${baseFont}`;
        const measurement = ctx.measureText(testString).width;
        if (measurement !== baselines[baseFont]) {
          detected = true;
          break;
        }
      }
      if (detected) {
        availableFonts.push(testFont);
      }
    }

    return availableFonts;
  }

  private getInstalledPlugins(): string[] {
    const plugins: string[] = [];
    for (let i = 0; i < navigator.plugins.length; i++) {
      plugins.push(navigator.plugins[i].name);
    }
    return plugins;
  }

  private async getNetworkInfo(): Promise<{connectionType?: string, downlink?: number, effectiveType?: string}> {
    const connection = (navigator as any).connection || 
                      (navigator as any).mozConnection || 
                      (navigator as any).webkitConnection;
    
    if (connection) {
      return {
        connectionType: connection.type,
        downlink: connection.downlink,
        effectiveType: connection.effectiveType
      };
    }
    return {};
  }

  private async getClientIP(): Promise<string> {
    try {
      // This would need to be implemented on the server side
      // For now, we'll let the server determine the IP
      return 'server-detected';
    } catch {
      return 'unknown';
    }
  }

  public async generateFingerprint(): Promise<DeviceFingerprint> {
    const [canvasFingerprint, webglFingerprint, audioFingerprint, networkInfo] = await Promise.all([
      this.getCanvasFingerprint(),
      this.getWebGLFingerprint(),
      this.getAudioFingerprint(),
      this.getNetworkInfo()
    ]);

    const sessionDuration = Date.now() - this.startTime;
    
    // Calculate typing pattern summary
    const typingPattern = this.keystrokes.length > 10 ? {
      averageKeyDuration: this.keystrokes.reduce((sum, k) => sum + k.duration, 0) / this.keystrokes.length,
      keystrokeCount: this.keystrokes.length,
      typingRhythm: this.calculateTypingRhythm()
    } : null;

    // Calculate mouse movement pattern summary
    const mouseMovement = this.mouseEvents.length > 20 ? {
      totalDistance: this.calculateMouseDistance(),
      averageSpeed: this.calculateMouseSpeed(),
      clickCount: this.mouseEvents.filter(e => e.type === 'click').length,
      movementPattern: this.calculateMovementPattern()
    } : null;

    return {
      // Network & Location
      ipAddress: await this.getClientIP(),
      userAgent: navigator.userAgent,
      acceptLanguage: navigator.language,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      
      // Device Properties
      screenResolution: `${screen.width}x${screen.height}`,
      colorDepth: screen.colorDepth,
      pixelRatio: window.devicePixelRatio,
      platform: navigator.platform,
      cookiesEnabled: navigator.cookieEnabled,
      doNotTrack: navigator.doNotTrack === '1',
      
      // Browser Fingerprinting
      canvasFingerprint,
      webglFingerprint,
      audioFingerprint,
      fontsAvailable: this.getAvailableFonts(),
      pluginsInstalled: this.getInstalledPlugins(),
      
      // Network Connection
      ...networkInfo,
      
      // Behavioral Data
      typingPattern,
      mouseMovement,
      sessionDuration,
      
      // Registration Context
      registrationHour: new Date().getHours(),
      referrerSource: document.referrer || 'direct'
    };
  }

  private calculateTypingRhythm(): number[] {
    const intervals: number[] = [];
    for (let i = 1; i < this.keystrokes.length; i++) {
      intervals.push(this.keystrokes[i].timestamp - this.keystrokes[i-1].timestamp);
    }
    return intervals.slice(0, 10); // Return first 10 intervals
  }

  private calculateMouseDistance(): number {
    let totalDistance = 0;
    for (let i = 1; i < this.mouseEvents.length; i++) {
      const prev = this.mouseEvents[i-1];
      const curr = this.mouseEvents[i];
      if (prev.type === 'move' && curr.type === 'move') {
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        totalDistance += Math.sqrt(dx * dx + dy * dy);
      }
    }
    return totalDistance;
  }

  private calculateMouseSpeed(): number {
    const movements = this.mouseEvents.filter(e => e.type === 'move');
    if (movements.length < 2) return 0;
    
    let totalSpeed = 0;
    for (let i = 1; i < movements.length; i++) {
      const prev = movements[i-1];
      const curr = movements[i];
      const distance = Math.sqrt(Math.pow(curr.x - prev.x, 2) + Math.pow(curr.y - prev.y, 2));
      const time = curr.timestamp - prev.timestamp;
      if (time > 0) {
        totalSpeed += distance / time;
      }
    }
    return totalSpeed / (movements.length - 1);
  }

  private calculateMovementPattern(): string {
    const movements = this.mouseEvents.filter(e => e.type === 'move');
    if (movements.length < 10) return 'insufficient-data';
    
    // Analyze movement patterns (smooth vs erratic)
    let directionChanges = 0;
    for (let i = 2; i < movements.length; i++) {
      const prev = movements[i-2];
      const curr = movements[i-1];
      const next = movements[i];
      
      const angle1 = Math.atan2(curr.y - prev.y, curr.x - prev.x);
      const angle2 = Math.atan2(next.y - curr.y, next.x - curr.x);
      const angleDiff = Math.abs(angle1 - angle2);
      
      if (angleDiff > Math.PI / 4) { // 45 degree threshold
        directionChanges++;
      }
    }
    
    const smoothness = 1 - (directionChanges / movements.length);
    return smoothness > 0.7 ? 'smooth' : smoothness > 0.4 ? 'normal' : 'erratic';
  }
}

// Utility function to create a hash from fingerprint data
export function hashFingerprint(fingerprint: DeviceFingerprint): string {
  const key = `${fingerprint.canvasFingerprint}|${fingerprint.webglFingerprint}|${fingerprint.userAgent}|${fingerprint.screenResolution}`;
  return btoa(key).substring(0, 32);
}

// Submit fingerprint to server
export async function submitFingerprint(fingerprint: DeviceFingerprint) {
  try {
    const response = await fetch('/api/fingerprint', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Include session cookies
      body: JSON.stringify(fingerprint),
    });

    if (!response.ok) {
      console.error('Failed to submit fingerprint:', response.statusText);
    }
  } catch (error) {
    console.error('Error submitting fingerprint:', error);
  }
}

// Auto-collect and submit fingerprint on login/registration
export async function collectAndSubmitFingerprint() {
  try {
    const collector = new FingerprintCollector();
    
    // Wait a bit for behavioral data to be collected
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const fingerprint = await collector.generateFingerprint();
    await submitFingerprint(fingerprint);
    
    // Submit again after more behavioral data is collected
    setTimeout(async () => {
      const updatedFingerprint = await collector.generateFingerprint();
      await submitFingerprint(updatedFingerprint);
    }, 30000); // After 30 seconds
    
  } catch (error) {
    console.error('Error in fingerprint collection:', error);
  }
}