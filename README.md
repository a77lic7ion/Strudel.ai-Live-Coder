# Strudel.ai Live Coder

A research-backed, AI-powered live coding assistant for music generation using Strudel.js and Google Gemini 2.5 Flash.

## Overview

Strudel.ai Live Coder is a React application that bridges natural language processing with live coding music performance. Users can describe musical ideas ("a fast techno beat with acid bass"), and the application uses the Gemini API to generate valid, executable Strudel.js code in real-time.

This project implements the **Backend-for-Frontend (BFF)** security pattern for API key management (conceptually in this demo, using client-side environment variables for ease of testing) and leverages the specific "Vibe Coding" workflow described in the architectural report.

## Features

- **Natural Language to Code**: Convert English prompts into complex Strudel.js music patterns.
- **Live Execution**: Directly run generated code in the browser using the Strudel audio engine.
- **Interactive Editor**: Edit the AI-generated code manually with syntax highlighting (CodeMirror).
- **Contextual Awareness**: The AI remembers previous prompts for iterative refinement ("make it faster", "add hi-hats").
- **Settings Management**: Configure API endpoints and connection testing.

## Architecture

The application is built with:

- **React 19**: Core UI framework.
- **Vite**: Build tool (conceptual).
- **@google/genai**: Official SDK for Gemini 2.5 Flash.
- **@strudel/web**: Audio engine and evaluation logic.
- **Tailwind CSS**: Styling.

### Security Note
As detailed in the *Deep Research Report*, production deployments should not expose the API Key in client-side code. This application reads `process.env.API_KEY`. In a Vercel deployment, this would be handled via Next.js API routes acting as a proxy.

## Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/your-username/strudel-ai.git
    cd strudel-ai
    ```

2.  **Install Dependencies** (if running locally with Node):
    ```bash
    npm install
    ```

3.  **Environment Setup**:
    Create a `.env` file in the root:
    ```
    API_KEY=your_google_gemini_api_key
    ```

4.  **Run**:
    ```bash
    npm run dev
    ```

## Usage guide

1.  **Enter Prompt**: Type a musical description in the prompt bar (e.g., "80s synth pop beat").
2.  **Generate**: Press Enter. The AI will generate the code.
3.  **Listen**: If "Auto-play" is enabled in Settings, music starts immediately. Otherwise, click the Play button in the "Generated Code" tab.
4.  **Refine**: Go back to the Prompt tab and ask for changes (e.g., "Add a arpeggiated bassline").
5.  **Edit**: Switch to the "Generated Code" tab to manually tweak the code.

## Troubleshooting

- **Audio not playing?** 
  - Check if "Auto-play" is enabled in Settings.
  - Ensure your browser allows audio autoplay (interact with the page first).
  - If you see "Qn is undefined", the Strudel library might not be fully loaded from the CDN. Refresh the page.
- **No code generated?**
  - Check your API Key in the environment variables.
  - Use the "Test API Connection" button in Settings to verify connectivity.

## License

MIT
