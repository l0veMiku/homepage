export interface FriendLink {
  site: string;
  url: string;
  owner: string;
  desc: string;
  image?: string;
  color?: string;
}

export const friendInfo: FriendLink = {
  site: '江无没有月',
  url: 'https://home.39miku.space/',
  owner: '江无',
  desc: '愿风有雨花有诗，愿江有月木有枝',
  image: 'https://home.39miku.space/miku-mark.webp',
  color: '#0e7c74',
};

export const friends: FriendLink[] = [];
