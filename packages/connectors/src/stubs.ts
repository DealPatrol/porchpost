import { NotImplementedError, type PostingConnector, type PublishOptions, type PublishResult, type SocialPost } from "./types.js";

/**
 * Google Business Profile (local posts) connector. Not implemented yet.
 * Planned: OAuth2 + `accounts/{a}/locations/{l}/localPosts` with topicType STANDARD.
 */
export class GoogleBusinessProfileConnector implements PostingConnector {
  readonly name = "google-business-profile";
  constructor(_opts: { accessToken?: string; locationIds?: string[] } = {}) {}
  async publish(_post: SocialPost, _opts?: PublishOptions): Promise<PublishResult> {
    throw new NotImplementedError("Google Business Profile");
  }
  async schedule(_post: SocialPost, _when: Date, _opts?: PublishOptions): Promise<PublishResult> {
    throw new NotImplementedError("Google Business Profile");
  }
}

/**
 * Facebook Page connector. Not implemented yet.
 * Planned: Graph API `/{page-id}/photos` and `/{page-id}/feed` with a Page access token.
 */
export class FacebookConnector implements PostingConnector {
  readonly name = "facebook";
  constructor(_opts: { pageAccessToken?: string; pageIds?: string[] } = {}) {}
  async publish(_post: SocialPost, _opts?: PublishOptions): Promise<PublishResult> {
    throw new NotImplementedError("Facebook");
  }
  async schedule(_post: SocialPost, _when: Date, _opts?: PublishOptions): Promise<PublishResult> {
    throw new NotImplementedError("Facebook");
  }
}
