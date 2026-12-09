import { useState } from 'react';
import Home from './screens/Home.jsx';

export default function App() {
  // Only Home exists for now; Wrapping and Player are added in later specs.
  const [screen] = useState('home');

  if (screen === 'home') {
    return (
      <Home
        onOpenSprint={(id) => console.log('open sprint', id)}
        onOpenSample={() => console.log('open sample')}
      />
    );
  }
  return null;
}
