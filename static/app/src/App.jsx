import { useEffect, useState } from 'react';
import { ping } from './api.js';

export default function App() {
  const [status, setStatus] = useState('Checking backend…');

  useEffect(() => {
    ping()
      .then((res) => setStatus(res?.ok ? 'Backend connected' : 'Backend did not answer'))
      .catch(() => setStatus('Backend did not answer'));
  }, []);

  return (
    <main className="placeholder">
      <h1>Sprint Wrapped</h1>
      <p>{status}</p>
    </main>
  );
}
