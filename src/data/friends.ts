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
  url: 'https://39miku.space',
  owner: '江无没有月',
  desc: '愿风有雨花有诗，愿江有月木有枝',
  image: 'https://home.39miku.space/miku-mark.webp',
  color: '#0e7c74',
};

export const friends: FriendLink[] = [
  {
    site: 'Liushenwuzhu-Alpaca 的 Blog',
    url: 'https://liushenwuzhu-alpaca.github.io',
    owner: 'Liushenwuzhu-Alpaca',
    desc: 'Liushenwuzhu-Alpaca 的个人博客，记录计算机专业学习、项目实践与日常思考。',
    image: 'https://liushenwuzhu-alpaca.github.io/avatar.jpg',
    color: '#7aa2c8',
  },
];
