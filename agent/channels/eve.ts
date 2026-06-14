import { eveChannel } from "eve/channels/eve";
import { localDev, none, vercelOidc } from "eve/channels/auth";

// This is a public workshop demo, so browser traffic is allowed via `none()`.
// For a real deployment, replace `none()` with your app's auth provider
// (Auth.js, Clerk, or a custom session check) so the agent isn't world-open.
export default eveChannel({
  auth: [
    // Open on localhost for `eve dev` and the REPL.
    localDev(),
    // Lets the Eve TUI and Vercel deployments reach the deployed agent.
    vercelOidc(),
    // Public demo: accept anonymous browser traffic.
    none(),
  ],
});
