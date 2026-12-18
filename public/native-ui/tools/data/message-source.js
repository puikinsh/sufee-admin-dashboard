// Store only stable record references. Derive a local URL when the record opens.
const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_.:-]{1,160}$/.test(id);

export function validSource(source) {
  if (source?.kind === 'lead') return source.threadId === 'crm' && validId(source.messageId);
  return (source?.kind === 'mail' || source?.kind === 'chat') &&
    validId(source.threadId) && validId(source.messageId);
}

export function sameSource(left, right) {
  return validSource(left) && left.kind === right?.kind &&
    left.threadId === right.threadId && left.messageId === right.messageId;
}
