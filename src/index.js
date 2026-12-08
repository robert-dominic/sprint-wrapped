import Resolver from '@forge/resolver';

const resolver = new Resolver();

// Test resolver: proves the frontend can reach the backend. Replaced by real resolvers from spec 01.
resolver.define('ping', () => ({ ok: true }));

export const handler = resolver.getDefinitions();
