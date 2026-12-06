/* Nowa Mini / Plus (베타) — 폰 브라우저 안에서 작은 AI 모델을 돌리는 워커
   - 모델 파일은 처음 한 번 Hugging Face에서 받고, 그다음부터는 브라우저 저장소(캐시)에서 불러와요.
   - 화면이 멈추지 않도록 이 파일은 따로(워커) 돌아가요. */
import { AutoTokenizer, AutoModelForCausalLM, TextStreamer, InterruptableStoppingCriteria }
  from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';

let tok = null, model = null, curId = null, busy = false, GEN = {};
const stop = new InterruptableStoppingCriteria();

function cleanText(t){
  return String(t || '')
    .replace(/<think>[\s\S]*?(<\/think>|$)/g, '')   // 생각 과정은 숨겨요
    .replace(/<\/?think>/g, '')
    .replace(/^\s+/, '');
}

async function load(d){
  const files = {};
  const cb = p => {
    if (p.status === 'progress' && p.file){
      files[p.file] = {l: p.loaded || 0, t: p.total || 0};
      let l = 0, t = 0; for (const k in files){ l += files[k].l; t += files[k].t; }
      self.postMessage({type: 'progress', loaded: l, total: t});
    }
  };
  let device = d.webgpu ? 'webgpu' : 'wasm';
  GEN = d.gen || {};
  const DT = d.dtype || {webgpu: 'q4f16', wasm: 'q4'};
  // 브라우저가 저장 공간을 마음대로 비우지 않게 부탁해요
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e){}
  try {
    tok = await AutoTokenizer.from_pretrained(d.repo, {progress_callback: cb});
    try {
      model = await AutoModelForCausalLM.from_pretrained(d.repo, {dtype: DT[device], device, progress_callback: cb});
    } catch (e){
      if (device !== 'webgpu') throw e;
      device = 'wasm';                                 // 그래픽 가속이 안 되면 느린 방식으로 다시
      self.postMessage({type: 'note', msg: 'slow'});
      model = await AutoModelForCausalLM.from_pretrained(d.repo, {dtype: DT.wasm, device, progress_callback: cb});
    }
    self.postMessage({type: 'warming'});            // 다 받았고, 이제 메모리에 올려요
    const w = tok('안녕');
    await model.generate({...w, max_new_tokens: 1});
    curId = d.key;
    self.postMessage({type: 'ready', key: d.key, device});
  } catch (e){
    tok = null; model = null; curId = null;
    self.postMessage({type: 'error', msg: String((e && e.message) || e).slice(0, 200)});
  }
}

async function gen(d){
  if (!model || busy) return self.postMessage({type: 'done', id: d.id, text: '', err: 'notready'});
  busy = true; stop.reset();
  let out = '', nTok = 0, t0 = 0;
  try {
    const inputs = tok.apply_chat_template(d.messages, {add_generation_prompt: true, return_dict: true, enable_thinking: false});
    const streamer = new TextStreamer(tok, {
      skip_prompt: true, skip_special_tokens: true,
      callback_function: t => { if (!t0) t0 = performance.now(); nTok++; out += t; self.postMessage({type: 'tok', id: d.id, text: cleanText(out)}); }
    });
    await model.generate({
      ...inputs, max_new_tokens: d.max || 140,
      do_sample: true, temperature: GEN.temperature || 0.35, top_p: GEN.top_p || 0.9, repetition_penalty: GEN.repetition_penalty || 1.15,
      streamer, stopping_criteria: stop
    });
    const sec = t0 ? (performance.now() - t0) / 1000 : 0;
    self.postMessage({type: 'done', id: d.id, text: cleanText(out), tps: sec > 0.3 && nTok > 4 ? nTok / sec : 0});
  } catch (e){
    self.postMessage({type: 'done', id: d.id, text: cleanText(out), err: String((e && e.message) || e).slice(0, 200)});
  }
  busy = false;
}

self.onmessage = e => {
  const d = e.data || {};
  if (d.type === 'load') load(d);
  else if (d.type === 'gen') gen(d);
  else if (d.type === 'stop') stop.interrupt();
};
