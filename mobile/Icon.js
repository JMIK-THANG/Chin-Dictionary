import Svg, { Path } from 'react-native-svg';

const paths = {
  Light:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  Dark:'M20 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 11 12Z',
  System:'M2 4h20v13H2zM12 17v4m-4 0h8',
  Down: 'M5 9l7 7 7-7',
  Up: 'M5 15l7-7 7 7',
  Menu: 'M3 5h18M3 12h18M3 19h18',
  Search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
  Close: 'M5 5l14 14M5 19L19 5',
  History: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 3',
  Favorites: 'M12 2l3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5 1.2-7-5-5 7-1Z',
  Listen: 'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6M19 6q6 6 0 12',
  Sunrise: 'M2 17h20M5 21h14M6 14a6 6 0 0 1 12 0M12 2v2M3 6l2 2M21 6l-2 2M1 12h2M21 12h2',
  Back: 'M15 5l-7 7 7 7',
  Settings:
    'M10 2h4l.5 2.3 1.7.7 2-1.3 2.1 2.1-1.3 2 .7 1.7L22 10v4l-2.3.5-.7 1.7 1.3 2-2.1 2.1-2-1.3-1.7.7L14 22h-4l-.5-2.3-1.7-.7-2 1.3-2.1-2.1 1.3-2-.7-1.7L2 14v-4l2.3-.5.7-1.7-1.3-2 2.1-2.1 2 1.3 1.7-.7ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
  Book: 'M40 12Q29 2 9 5V38Q27 35 40 45Q53 35 71 38V5Q51 2 40 12V45M9 11H3V46H34Q40 52 46 46H77V11H71',
};

export default function Icon({ name, size = 22, color = '#09224b', filled = false }) {
  const book = name === 'Book';
  return (
    <Svg
      width={size}
      height={book ? size * 0.65 : size}
      viewBox={book ? '0 0 80 52' : '0 0 24 24'}
    >
      <Path
        d={paths[name]}
        stroke={color}
        strokeWidth={book ? 3.5 : 1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={filled ? color : 'none'}
      />
    </Svg>
  );
}
