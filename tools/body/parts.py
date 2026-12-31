"""Which anatomical meshes make up each trainable muscle. Names are the right-hand ones from the source's own list."""
import csv, os
D = os.environ['BODYPARTS3D']
REGIONS = {
 'chestU': ['clavicular part of right pectoralis major'],
 'chest': ['sternocostal part of right pectoralis major', 'abdominal part of right pectoralis major'],
 'deltF': ['clavicular part of right deltoid'],
 'deltS': ['acromial part of right deltoid'],
 'deltR': ['spinal part of right deltoid'],
 'cuff': ['right infraspinatus muscle', 'right teres minor', 'right supraspinatus'],
 'trapsU': ['descending part of right trapezius'],
 'midback': ['transverse part of right trapezius', 'ascending part of right trapezius', 'right rhomboid major', 'right rhomboid minor'],
 'lats': ['right latissimus dorsi', 'right teres major'],
 'lower': ['right iliocostalis lumborum', 'right longissimus thoracis', 'right iliocostalis thoracis', 'right spinalis thoracis', 'right multifidus'],
 'biceps': ['long head of right biceps brachii', 'short head of right biceps brachii', 'right brachialis', 'right coracobrachialis'],
 'triceps': ['long head of right triceps brachii', 'lateral head of right triceps brachii', 'medial head of right triceps brachii', 'right anconeus'],
 'forearms': ['right brachioradialis', 'right extensor carpi radialis longus', 'right extensor carpi radialis brevis', 'right extensor digitorum', 'right extensor digiti minimi', 'humeral head of right extensor carpi ulnaris', 'ulnar head of right extensor carpi ulnaris', 'right flexor carpi radialis', 'right palmaris longus', 'humeral head of right flexor carpi ulnaris', 'ulnar head of right flexor carpi ulnaris', 'humeroulnar head of right flexor digitorum superficialis', 'radial head of right flexor digitorum superficialis', 'humeral head of right pronator teres', 'ulnar head of right pronator teres', 'right flexor digitorum profundus', 'right flexor pollicis longus', 'right supinator', 'right extensor pollicis brevis', 'right extensor pollicis longus', 'right abductor pollicis longus', 'right extensor indicis'],
 'abs': ['right rectus abdominis'],
 'obliques': ['right external oblique'],
 'serratus': ['right serratus anterior'],
 'glutes': ['right gluteus maximus'],
 'abductors': ['right gluteus medius', 'right gluteus minimus', 'right tensor fasciae latae'],
 'adductors': ['right adductor longus', 'right adductor brevis', 'right adductor magnus', 'right adductor minimus', 'right gracilis', 'right pectineus'],
 'hipflex': ['right sartorius', 'right iliacus', 'right psoas major'],
 'quads': ['right rectus femoris', 'right vastus lateralis', 'right vastus medialis', 'right vastus intermedius'],
 'hams': ['long head of right biceps femoris', 'short head of right biceps femoris', 'right semitendinosus', 'right semimembranosus'],
 'calves': ['medial head of right gastrocnemius', 'lateral head of right gastrocnemius', 'right soleus', 'right plantaris'],
 'shins': ['right tibialis anterior', 'right extensor digitorum longus', 'right extensor hallucis longus', 'right fibularis longus', 'right fibularis brevis', 'right fibularis tertius'],
 'neck': ['right sternocleidomastoid', 'right sternohyoid', 'right omohyoid', 'right splenius capitis', 'right levator scapulae', 'right scalenus medius', 'right scalenus anterior', 'right scalenus posterior', 'right semispinalis capitis', 'right splenius cervicis'],
}
def index():
    names = {}
    for line in open(D + '/parts_list_e.txt', encoding='utf-8', errors='replace').read().split('\n')[1:]:
        r = line.split('\t')
        if len(r) >= 2: names[r[-1].strip()] = r[0].strip()
    return names
NAMES = index()
def path(name):
    k = NAMES.get(name)
    if not k: return None
    f = f'{D}/stl/{k}.stl'
    return f if os.path.exists(f) else None
