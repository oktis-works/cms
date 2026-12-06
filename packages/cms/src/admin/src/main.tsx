import { render } from 'solid-js/web';
import App from './App';

// App owns the Router (it declares every route). Wrapping it in a second
// Router left the outer one with no route definitions, so it rendered nothing
// and the Admin page stayed blank once the bundle loaded.
render(() => <App />, document.getElementById('app')!);