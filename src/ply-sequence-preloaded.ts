import { Events } from './events';
import { Splat } from './splat';

/**
 * Preloaded PLY Sequence Manager
 * 
 * This implementation preloads ALL frames into memory for instant frame transitions.
 * Trade-off: High memory usage for maximum performance.
 */

interface PreloadProgress {
    loaded: number;
    total: number;
    currentFile?: string;
    memoryUsage?: number;
}

const registerPreloadedPlySequenceEvents = (events: Events) => {
    let sequenceFiles: File[] = [];
    let preloadedSplats: Splat[] = [];
    let currentFrame = -1;
    let isPreloading = false;
    let isPreloaded = false;

    // Memory tracking
    let totalMemoryUsage = 0;

    const setFrames = async (files: File[]) => {
        // Clean up previous sequence
        cleanup();

        // eslint-disable-next-line regexp/no-super-linear-backtracking
        const regex = /(.*?)(\d+)(?:\.compressed)?\.ply$/;

        // sort frames by trailing number, if it exists
        const sorter = (a: File, b: File) => {
            const avalue = a.name?.toLowerCase().match(regex)?.[2];
            const bvalue = b.name?.toLowerCase().match(regex)?.[2];
            return (avalue && bvalue) ? parseInt(avalue, 10) - parseInt(bvalue, 10) : 0;
        };

        sequenceFiles = files.slice();
        sequenceFiles.sort(sorter);
        
        // Initialize arrays
        preloadedSplats = new Array(sequenceFiles.length).fill(null);
        
        events.fire('timeline.frames', sequenceFiles.length);
        
        console.log(`[PreloadedSequence] Starting preload of ${sequenceFiles.length} frames...`);
        
        // Start preloading
        await preloadAllFrames();
    };

    // resolves on first render frame
    const firstRender = (splat: Splat) => {
        return new Promise<void>((resolve) => {
            const handler = () => {
                splat.entity.gsplat.instance.sorter.off('updated', handler);
                resolve();
            };
            splat.entity.gsplat.instance.sorter.on('updated', handler);
        });
    };

    const preloadAllFrames = async () => {
        if (isPreloading || sequenceFiles.length === 0) {
            return;
        }

        isPreloading = true;
        isPreloaded = false;
        totalMemoryUsage = 0;

        console.log(`[PreloadedSequence] Preloading ${sequenceFiles.length} frames...`);

        try {
            // Fire initial progress event
            events.fire('sequence.preloadProgress', {
                loaded: 0,
                total: sequenceFiles.length,
                currentFile: sequenceFiles[0]?.name
            } as PreloadProgress);

            // Load frames in parallel batches to avoid overwhelming the system
            const batchSize = 3; // Load 3 frames at a time
            const batches: File[][] = [];
            
            for (let i = 0; i < sequenceFiles.length; i += batchSize) {
                batches.push(sequenceFiles.slice(i, i + batchSize));
            }

            let loadedCount = 0;

            for (const batch of batches) {
                const batchPromises = batch.map(async (file, batchIndex) => {
                    const frameIndex = batches.indexOf(batch) * batchSize + batchIndex;
                    return preloadFrame(frameIndex, file);
                });

                await Promise.all(batchPromises);
                loadedCount += batch.length;

                // Update progress
                events.fire('sequence.preloadProgress', {
                    loaded: loadedCount,
                    total: sequenceFiles.length,
                    currentFile: loadedCount < sequenceFiles.length ? sequenceFiles[loadedCount].name : undefined,
                    memoryUsage: totalMemoryUsage
                } as PreloadProgress);

                // Small delay to prevent blocking the main thread
                await new Promise(resolve => setTimeout(resolve, 10));
            }

            isPreloaded = true;
            console.log(`[PreloadedSequence] Preloading complete! ${sequenceFiles.length} frames loaded.`);
            console.log(`[PreloadedSequence] Estimated memory usage: ${(totalMemoryUsage / 1024 / 1024).toFixed(2)} MB`);

            // Fire completion event
            events.fire('sequence.preloadComplete', {
                frameCount: sequenceFiles.length,
                memoryUsage: totalMemoryUsage
            });

            // Set to first frame
            if (sequenceFiles.length > 0) {
                setFrame(0);
            }

        } catch (error) {
            console.error('[PreloadedSequence] Error during preloading:', error);
            events.fire('sequence.preloadError', error);
        } finally {
            isPreloading = false;
        }
    };

    const preloadFrame = async (frameIndex: number, file: File): Promise<void> => {
        try {
            const importFiles = [{
                filename: file.name,
                contents: file
            }];
            const results = await events.invoke('import', importFiles, true) as Splat[];
            const splat = results[0];
            
            if (!splat) {
                throw new Error(`Failed to import frame ${frameIndex}: ${file.name}`);
            }

            // Wait for first render to complete
            await firstRender(splat);

            // Hide the splat initially (all frames start hidden)
            splat.visible = false;

            // Store the preloaded splat
            preloadedSplats[frameIndex] = splat;

            // Estimate memory usage (rough calculation)
            const estimatedSize = splat.numSplats * 60; // ~60 bytes per splat (rough estimate)
            totalMemoryUsage += estimatedSize;

            console.log(`[PreloadedSequence] Preloaded frame ${frameIndex}: ${file.name} (${splat.numSplats} splats)`);

        } catch (error) {
            console.error(`[PreloadedSequence] Failed to preload frame ${frameIndex}:`, error);
            throw error;
        }
    };

    const setFrame = (frame: number) => {
        if (frame < 0 || frame >= sequenceFiles.length) {
            return;
        }

        if (frame === currentFrame) {
            return;
        }

        if (!isPreloaded) {
            console.warn(`[PreloadedSequence] Sequence not fully preloaded yet. Current frame: ${frame}`);
            return;
        }

        // Hide current frame
        if (currentFrame >= 0 && currentFrame < preloadedSplats.length && preloadedSplats[currentFrame]) {
            preloadedSplats[currentFrame].visible = false;
        }

        // Show new frame (instant transition!)
        if (preloadedSplats[frame]) {
            preloadedSplats[frame].visible = true;
            currentFrame = frame;
            
            console.log(`[PreloadedSequence] Instant frame transition to ${frame}`);
        } else {
            console.error(`[PreloadedSequence] Frame ${frame} not preloaded!`);
        }
    };

    const cleanup = () => {
        console.log('[PreloadedSequence] Cleaning up previous sequence...');
        
        // Destroy all preloaded splats
        preloadedSplats.forEach((splat, index) => {
            if (splat) {
                console.log(`[PreloadedSequence] Destroying frame ${index}`);
                splat.destroy();
            }
        });

        // Reset state
        preloadedSplats = [];
        sequenceFiles = [];
        currentFrame = -1;
        isPreloaded = false;
        isPreloading = false;
        totalMemoryUsage = 0;
    };

    // Public API functions
    const getPreloadStatus = () => ({
        isPreloading,
        isPreloaded,
        frameCount: sequenceFiles.length,
        currentFrame,
        memoryUsage: totalMemoryUsage
    });

    const getMemoryInfo = () => {
        const frameCount = preloadedSplats.filter(s => s !== null).length;
        const avgSplatCount = frameCount > 0 ? 
            preloadedSplats.filter(s => s !== null).reduce((sum, s) => sum + s.numSplats, 0) / frameCount : 0;
        
        return {
            totalFrames: sequenceFiles.length,
            loadedFrames: frameCount,
            totalMemoryUsage,
            avgSplatCount,
            estimatedMB: totalMemoryUsage / 1024 / 1024
        };
    };

    // Event handlers
    events.on('plysequence.setFrames', (files: File[]) => {
        setFrames(files);
    });

    events.on('timeline.frame', (frame: number) => {
        setFrame(frame);
    });

    // Expose additional functions for debugging/monitoring and sequence editing
    events.function('sequence.preloadStatus', getPreloadStatus);
    events.function('sequence.memoryInfo', getMemoryInfo);
    events.function('sequence.cleanup', cleanup);
    events.function('sequence.getAllSplats', () => preloadedSplats.filter(s => s !== null));

    // Cleanup on page unload
    window.addEventListener('beforeunload', cleanup);
};

export { registerPreloadedPlySequenceEvents };