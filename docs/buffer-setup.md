# Connect Buffer

1. Connect the intended business channels in Buffer and confirm posting privileges. Check that the target network and media format are supported.
2. The core connector targets Buffer REST v1. Confirm your account has compatible API access before enabling live mode. A token for a different API version may require a connector update.
3. Store BUFFER_ACCESS_TOKEN in the server environment. After building core, list accessible destinations from the repository root.

```sh
node --env-file=.env --input-type=module -e 'import { BufferConnector } from "@porchpost/connectors"; console.log(await new BufferConnector().listProfiles())'
```

4. Set BUFFER_PROFILE_IDS to the selected IDs separated by commas. Start with a single test channel. Keep credentials and profile listings private.
5. Review a dry-run draft and its destination. Only when ready for real posts, set PORCHPOST_LIVE=1, restart the service and approve one authorized post. Confirm it landed on the intended channel before enabling scheduling.

For authorization errors check token scope, API version and channel connection. Check the Buffer queue before retrying a timeout to avoid duplicates. Disable live mode and restart to pause new submissions. Manage already queued posts in Buffer.
