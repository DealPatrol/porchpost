import { repo } from "../site";
export const metadata = {
  title: "Documentation",
  description:
    "Run the PorchPost CLI and connect an MCP client. Open source under the MIT license.",
  alternates: { canonical: "/docs" },
};
const mcp = {
  mcpServers: {
    porchpost: {
      command: "npx",
      args: ["-y", "@porchpost/mcp"],
      env: { XAI_API_KEY: "...", BUFFER_ACCESS_TOKEN: "..." },
    },
  },
};
export default function Docs() {
  return (
    <section className="wrap max-w-3xl py-16 space-y-6">
      <h1>Developer docs</h1>
      <p>
        Use Node 20+. These examples require the core packages to be published.
        Keep keys in private local configuration.
      </p>
      <h2>Draft with the CLI</h2>
      <p>Set XAI_API_KEY in your shell, then try a local draft.</p>
      <pre className="card overflow-auto">
        npx porchpost draft --trade lawn --town Cullman
      </pre>
      <h2>Connect an MCP client</h2>
      <p>
        Merge this into the client configuration, replace the placeholders and
        restart your client.
      </p>
      <pre className="card overflow-auto">{JSON.stringify(mcp, null, 2)}</pre>
      <a className="btn" href={repo + "/tree/main/docs"}>
        Setup guides ↗
      </a>
    </section>
  );
}
