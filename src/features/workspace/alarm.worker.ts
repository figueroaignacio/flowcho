/** Background tabs slow their own timers down to once a minute. A worker keeps time. */
const scope = self as unknown as {
  onmessage: (event: MessageEvent<number | null>) => void;
  postMessage: (message: null) => void;
};

let timer: ReturnType<typeof setTimeout> | undefined;

scope.onmessage = ({ data: delay }) => {
  clearTimeout(timer);
  if (delay !== null) timer = setTimeout(() => scope.postMessage(null), delay);
};
