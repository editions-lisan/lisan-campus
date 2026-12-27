# profondeur (Depth Anything v2 small) de chaque plan
import cv2,numpy as np,onnxruntime as ort,sys
s=ort.InferenceSession('depth.onnx',providers=['CPUExecutionProvider'])
for n in sys.argv[1:]:
    im=cv2.cvtColor(cv2.imread(f'img/s{n}.png'),cv2.COLOR_BGR2RGB)
    x=cv2.resize(im,(518,924),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    x=((x-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(np.float32)
    d=s.run(None,{'pixel_values':x})[0][0]; d=(d-d.min())/(d.max()-d.min())
    d=cv2.dilate(d,np.ones((7,7))); d=cv2.GaussianBlur(d,(0,0),4)
    cv2.imwrite(f'img/d{n}.png',(cv2.resize(d,(1152,2048),interpolation=cv2.INTER_CUBIC).clip(0,1)*255).astype(np.uint8)); print(n)
