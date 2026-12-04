export interface FriendLink {
  site: string;
  url: string;
  owner: string;
  desc: string;
  image?: string;
  color?: string;
}

export const friends: FriendLink[] = [];
