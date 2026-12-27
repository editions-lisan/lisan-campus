import torch,sys,cv2
from diffusers import AutoencoderKL
torch.set_num_threads(2); v=AutoencoderKL.from_pretrained('zi/vae',torch_dtype=torch.bfloat16); v.enable_tiling()
for q in sys.argv[1:]:
    x=torch.load(f'img/{q}.lat')
    with torch.inference_mode(): im=v.decode((x/v.config.scaling_factor+v.config.shift_factor).to(torch.bfloat16),return_dict=False)[0].float()
    cv2.imwrite(f'img/{q}.png',((im[0].permute(1,2,0)/2+.5).clamp(0,1)*255).byte().numpy()[...,::-1].copy()); print(q)
