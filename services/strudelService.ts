import { evaluate, samples } from '@strudel/web';

export const initStrudel = () => {
  try {
    // Preload some common samples or setup defaults
    // This connects to the official Strudel sample library
    samples({
      github: 'tidalcycles/dirt-samples',
    });
  } catch (e) {
    console.warn("Failed to initialize Strudel samples:", e);
  }
};

export const playCode = async (code: string) => {
  try {
    // Evaluate the code string within the Strudel engine
    // logic matches `editor.evaluate()` from the Strudel REPL
    await evaluate(code);
  } catch (err) {
    console.error("Strudel Evaluation Error:", err);
    // Throwing here allows the UI to show the error toast, 
    // but we ensure the error object is readable
    throw new Error(err instanceof Error ? err.message : String(err));
  }
};

export const stopAudio = () => {
  try {
    // The 'stop' named export is not available in the CDN bundle.
    // Evaluating the 'silence' pattern stops the scheduler playback.
    evaluate('silence');
  } catch (err) {
    console.error("Failed to stop audio:", err);
  }
};
