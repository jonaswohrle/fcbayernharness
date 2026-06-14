import { defineSandbox, defaultBackend } from "eve/sandbox";

// The agent's single sandbox. Files under `sandbox/workspace/**` are seeded into
// `/workspace` at session start — that is how the Bundesliga semantic layer
// (`/workspace/semantic-layer/**`) reaches the model's bash / read_file / grep tools.
//
// `defaultBackend()` runs the local backend under `eve dev` and Vercel Sandbox on
// hosted Vercel builds, with no code change between environments.
export default defineSandbox({
  backend: defaultBackend(),
});
