# voix : narration française et répliques anglaises (Qwen3-TTS VoiceDesign, voix inventées d'après une description)
import torch,sys,soundfile as sf,time,json
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(2)
m=Qwen3TTSModel.from_pretrained("vd",device_map="cpu",dtype=torch.bfloat16)
V={"nar":("French","Voix d'homme jeune, environ vingt-huit ans, chaleureuse, vive et complice, avec un sourire dans la voix, diction française très claire. Il raconte une petite histoire à un ami : naturel, rythmé, tendre et un peu amusé, jamais publicitaire."),
"m1":("English","A friendly male tourist in his thirties, British accent, cheerful, clear and natural street conversation, slightly loud as when stopping someone on the sidewalk."),
"f1":("English","A warm young woman teacher, clear neutral English accent, calm, precise and encouraging articulation, moderate slow pace."),
"f2":("English","A lively young West African woman, clear English, cheerful, asking a price at a market."),
"m2":("English","A cheerful young man in his twenties, clear English, relaxed, politely calling a waiter in a restaurant."),
"f3":("English","A kind woman in her forties, West African English accent, warm and polite, clear natural voice, speaking to someone on the street."),
"k":("English","A friendly young West African man of twenty-one, light soft voice, clear English, warm and natural, smiling."),
"yao":("English","A jovial West African man of fifty, deep generous voice, warm laugh in the voice, welcoming his niece with open arms.")}
E=json.load(open('en.json'))
for a in sys.argv[1:]:
    k,seed=a.split(':'); torch.manual_seed(int(seed)); t=time.time(); who,txt=('nar',open('texte.txt').read().strip()) if k=='nar' else E[k]
    w,sr=m.generate_voice_design(text=txt,language=V[who][0],instruct=V[who][1]); sf.write(f'vo/{k}_{seed}.wav',w[0],sr); print(k,seed,round(len(w[0])/sr,1),'s en',round(time.time()-t),flush=True)
