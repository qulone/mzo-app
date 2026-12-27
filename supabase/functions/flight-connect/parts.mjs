// The clock changes on every RPC. Keep it outside the stable compressed bytes.
// No session or response is retained between requests. Every part goes through
// the same authenticated snapshot RPC, including after a role change or logout.
const pageSize = 8192;
export const maxParts = 64;
export async function snapshotPage(snapshot,index) {
  const {time,...rest}=snapshot;
  const bytes=new TextEncoder().encode(JSON.stringify(rest));
  if(bytes.length<=pageSize && index===0)return snapshot;
  const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'));
  const packed=new Uint8Array(await new Response(stream).arrayBuffer());
  const count=Math.ceil(packed.length/pageSize);
  if(count>maxParts||index>=count)return null;
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',packed));
  const encode=data=>btoa(String.fromCharCode(...data));
  return {time,chunk:{index,count,tag:encode(digest),data:encode(packed.subarray(index*pageSize,(index+1)*pageSize))}};
}
