/// <reference lib="webworker" />
import { executeRegex } from '../../core/utils/regex.utils';
import type { RegexWorkerRequest, RegexWorkerResponse } from './regex-runner';

addEventListener('message', ({ data }: MessageEvent<RegexWorkerRequest>) => {
  const response: RegexWorkerResponse = {
    id: data.id,
    result: executeRegex(data.pattern, data.flags, data.text),
  };
  postMessage(response);
});
