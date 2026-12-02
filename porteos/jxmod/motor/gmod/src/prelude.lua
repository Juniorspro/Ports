
local string, table, math, pairs, ipairs, type, tostring, tonumber, next, select, setmetatable, getmetatable, rawget, rawset =
      string, table, math, pairs, ipairs, type, tostring, tonumber, next, select, setmetatable, getmetatable, rawget, rawset

-- ---------- constantes (valores de la wiki) ----------
local function enum(pre, t) for k, v in pairs(t) do _G[pre .. k] = v end end
enum("TYPE_", { NONE=-1, INVALID=-1, NIL=0, BOOL=1, LIGHTUSERDATA=2, NUMBER=3, STRING=4, TABLE=5, FUNCTION=6, USERDATA=7, THREAD=8, ENTITY=9, VECTOR=10, ANGLE=11, PHYSOBJ=12, SAVE=13, RESTORE=14, DAMAGEINFO=15, EFFECTDATA=16, MOVEDATA=17, RECIPIENTFILTER=18, USERCMD=19, SCRIPTEDVEHICLE=20, MATERIAL=21, PANEL=22, PARTICLE=23, PARTICLEEMITTER=24, TEXTURE=25, USERMSG=26, CONVAR=27, IMESH=28, MATRIX=29, SOUND=30, PIXELVISHANDLE=31, DLIGHT=32, VIDEO=33, FILE=34, LOCOMOTION=35, PATH=36, NAVAREA=37, SOUNDHANDLE=38, NAVLADDER=39, PARTICLESYSTEM=40, PROJECTEDTEXTURE=41, PHYSCOLLIDE=42, SURFACEINFO=43, COUNT=44, COLOR=255 })
enum("DMG_", { GENERIC=0, CRUSH=1, BULLET=2, SLASH=4, BURN=8, VEHICLE=16, FALL=32, BLAST=64, CLUB=128, SHOCK=256, SONIC=512, ENERGYBEAM=1024, PREVENT_PHYSICS_FORCE=2048, NEVERGIB=4096, ALWAYSGIB=8192, DROWN=16384, PARALYZE=32768, NERVEGAS=65536, POISON=131072, RADIATION=262144, DROWNRECOVER=524288, ACID=1048576, SLOWBURN=2097152, REMOVENORAGDOLL=4194304, PHYSGUN=8388608, PLASMA=16777216, AIRBOAT=33554432, DISSOLVE=67108864, BLAST_SURFACE=134217728, DIRECT=268435456, BUCKSHOT=536870912, SNIPER=1073741824, MISSILEDEFENSE=2147483648 })
enum("IN_", { ATTACK=1, JUMP=2, DUCK=4, FORWARD=8, BACK=16, USE=32, CANCEL=64, LEFT=128, RIGHT=256, MOVELEFT=512, MOVERIGHT=1024, ATTACK2=2048, RUN=4096, RELOAD=8192, ALT1=16384, ALT2=32768, SCORE=65536, SPEED=131072, WALK=262144, ZOOM=524288, WEAPON1=1048576, WEAPON2=2097152, BULLRUSH=4194304, GRENADE1=8388608, GRENADE2=16777216 })
enum("MOVETYPE_", { NONE=0, ISOMETRIC=1, WALK=2, STEP=3, FLY=4, FLYGRAVITY=5, VPHYSICS=6, PUSH=7, NOCLIP=8, LADDER=9, OBSERVER=10, CUSTOM=11 })
-- (las banderas de dibujo de los modelos: ARC9 las mira en cada cuadro con bit.band y sin ellas tiraba error)
enum("STUDIO_", { RENDER=1, VIEWXFORMATTACHMENTS=2, DRAWTRANSLUCENTSUBMODELS=4, TWOPASS=8, STATIC_LIGHTING=16, WIREFRAME=32, ITEM_BLINK=64, NOSHADOWS=128, WIREFRAME_VCOLLIDE=256, GENERATE_STATS=16777216, SSAODEPTHTEXTURE=134217728, SHADOWDEPTHTEXTURE=1073741824, TRANSPARENCY=2147483648 })
enum("GLOBAL_", { OFF=0, ON=1, DEAD=2 })
enum("MOVECOLLIDE_", { DEFAULT=0, FLY_BOUNCE=1, FLY_CUSTOM=2, FLY_SLIDE=3, COUNT=4 })
enum("SOLID_", { NONE=0, BSP=1, BBOX=2, OBB=3, OBB_YAW=4, CUSTOM=5, VPHYSICS=6 })
enum("FSOLID_", { CUSTOMRAYTEST=1, CUSTOMBOXTEST=2, NOT_SOLID=4, TRIGGER=8, NOT_STANDABLE=16, VOLUME_CONTENTS=32, FORCE_WORLD_ALIGNED=64, USE_TRIGGER_BOUNDS=128, ROOT_PARENT_ALIGNED=256, TRIGGER_TOUCH_DEBRIS=512, MAX_BITS=10 })
enum("COLLISION_GROUP_", { NONE=0, DEBRIS=1, DEBRIS_TRIGGER=2, INTERACTIVE_DEBRIS=3, INTERACTIVE=4, PLAYER=5, BREAKABLE_GLASS=6, VEHICLE=7, PLAYER_MOVEMENT=8, NPC=9, IN_VEHICLE=10, WEAPON=11, VEHICLE_CLIP=12, PROJECTILE=13, DOOR_BLOCKER=14, PASSABLE_DOOR=15, DISSOLVING=16, PUSHAWAY=17, NPC_ACTOR=18, NPC_SCRIPTED=19, WORLD=20 })
enum("SIM_", { NOTHING=0, LOCAL_ACCELERATION=1, LOCAL_FORCE=2, GLOBAL_ACCELERATION=3, GLOBAL_FORCE=4 })
enum("RENDERMODE_", { NORMAL=0, TRANSCOLOR=1, TRANSTEXTURE=2, GLOW=3, TRANSALPHA=4, TRANSADD=5, ENVIROMENTAL=6, TRANSADDFRAMEBLEND=7, TRANSALPHADD=8, WORLDGLOW=9, NONE=10 })
enum("RENDERGROUP_", { STATIC_HUGE=0, OPAQUE_HUGE=1, STATIC=6, OPAQUE=7, TRANSLUCENT=8, BOTH=9, VIEWMODEL=10, VIEWMODEL_TRANSLUCENT=11, OPAQUE_BRUSH=12, OTHER=13 })
enum("kRenderFx", { None=0, PulseSlow=1, PulseFast=2, PulseSlowWide=3, PulseFastWide=4, FadeSlow=5, FadeFast=6, SolidSlow=7, SolidFast=8, StrobeSlow=9, StrobeFast=10, StrobeFaster=11, FlickerSlow=12, FlickerFast=13, NoDissipation=14, Distort=15, Hologram=16, Explode=17, GlowShell=18, ClampMinScale=19, EnvRain=20, EnvSnow=21, Spotlight=22, Ragdoll=23, PulseFastWider=24 })
enum("TEXT_ALIGN_", { LEFT=0, CENTER=1, RIGHT=2, TOP=3, BOTTOM=4 })
enum("HITGROUP_", { GENERIC=0, HEAD=1, CHEST=2, STOMACH=3, LEFTARM=4, RIGHTARM=5, LEFTLEG=6, RIGHTLEG=7, GEAR=10 })
enum("NOTIFY_", { GENERIC=0, ERROR=1, UNDO=2, HINT=3, CLEANUP=4 })
enum("CHAN_", { REPLACE=-1, AUTO=0, WEAPON=1, VOICE=2, ITEM=3, BODY=4, STREAM=5, STATIC=6, VOICE2=7, VOICE_BASE=8, USER_BASE=136 })
enum("SNDLVL_", { NONE=0, ["20dB"]=20, ["25dB"]=25, ["30dB"]=30, ["35dB"]=35, ["40dB"]=40, ["45dB"]=45, ["50dB"]=50, ["55dB"]=55, IDLE=60, ["60dB"]=60, ["65dB"]=65, STATIC=66, ["70dB"]=70, NORM=75, ["75dB"]=75, ["80dB"]=80, TALKING=80, ["85dB"]=85, ["90dB"]=90, ["95dB"]=95, ["100dB"]=100, ["105dB"]=105, ["110dB"]=110, ["120dB"]=120, ["130dB"]=130, GUNFIRE=140, ["140dB"]=140, ["150dB"]=150, ["180dB"]=180 })
enum("FCVAR_", { NONE=0, UNREGISTERED=1, DEVELOPMENTONLY=2, GAMEDLL=4, CLIENTDLL=8, HIDDEN=16, PROTECTED=32, SPONLY=64, ARCHIVE=128, NOTIFY=256, USERINFO=512, PRINTABLEONLY=1024, UNLOGGED=2048, NEVER_AS_STRING=4096, REPLICATED=8192, CHEAT=16384, SS=32768, DEMO=65536, DONTRECORD=131072, SS_ADDED=262144, LUA_CLIENT=262144, LUA_SERVER=524288, RELEASE=524288, NOT_CONNECTED=4194304, MATERIAL_SYSTEM_THREAD=8388608, ARCHIVE_XBOX=16777216, ACCESSIBLE_FROM_THREADS=33554432, SERVER_CAN_EXECUTE=268435456, SERVER_CANNOT_QUERY=536870912, CLIENTCMD_CAN_EXECUTE=1073741824 })
enum("EF_", { BONEMERGE=1, BRIGHTLIGHT=2, DIMLIGHT=4, NOINTERP=8, NOSHADOW=16, NODRAW=32, NORECEIVESHADOW=64, BONEMERGE_FASTCULL=128, ITEM_BLINK=256, PARENT_ANIMATES=512, FOLLOWBONE=1024 })
enum("FL_", { FLY=2048, SWIM=4096, CONVEYOR=8192, NPC=16384, ONGROUND=1, DUCKING=2, ANIMDUCKING=4, WATERJUMP=8, ONTRAIN=16, INRAIN=32, FROZEN=64, ATCONTROLS=128, CLIENT=256, FAKECLIENT=512, INWATER=1024, GODMODE=32768, NOTARGET=65536, AIMTARGET=131072, PARTIALGROUND=262144, STATICPROP=524288, GRAPHED=1048576, GRENADE=2097152, STEPMOVEMENT=4194304, DONTTOUCH=8388608, BASEVELOCITY=16777216, WORLDBRUSH=33554432, OBJECT=67108864, KILLME=134217728, ONFIRE=268435456, DISSOLVING=536870912, TRANSRAGDOLL=1073741824, UNBLOCKABLE_BY_PLAYER=2147483648 })
enum("MASK_", { SOLID=33570827, PLAYERSOLID=33636363, NPCSOLID=33701899, WATER=16432, OPAQUE=16513, SHOT=1174421507, SHOT_HULL=100679691, SHOT_PORTAL=33570819, VISIBLE=24705, ALL=4294967295, DEADSOLID=65547, NPCWORLDSTATIC=131083, SOLID_BRUSHONLY=16395, PLAYERSOLID_BRUSHONLY=81931, NPCSOLID_BRUSHONLY=147467, SPLITAREAPORTAL=48, CURRENT=16515072, BLOCKLOS=16449, BLOCKLOS_AND_NPCS=33570881, OPAQUE_AND_NPCS=33570945, VISIBLE_AND_NPCS=33579137 })
enum("CONTENTS_", { EMPTY=0, SOLID=1, WINDOW=2, AUX=4, GRATE=8, SLIME=16, WATER=32, BLOCKLOS=64, OPAQUE=128, TESTFOGVOLUME=256, TEAM4=512, TEAM3=1024, TEAM1=2048, TEAM2=4096, IGNORE_NODRAW_OPAQUE=8192, MOVEABLE=16384, AREAPORTAL=32768, PLAYERCLIP=65536, MONSTERCLIP=131072, CURRENT_0=262144, CURRENT_90=524288, CURRENT_180=1048576, CURRENT_270=2097152, CURRENT_UP=4194304, CURRENT_DOWN=8388608, ORIGIN=16777216, MONSTER=33554432, DEBRIS=67108864, DETAIL=134217728, TRANSLUCENT=268435456, LADDER=536870912, HITBOX=1073741824 })
enum("SURF_", { LIGHT=1, SKY2D=2, SKY=4, WARP=8, TRANS=16, NOPORTAL=32, TRIGGER=64, NODRAW=128, HINT=256, SKIP=512, NOLIGHT=1024, BUMPLIGHT=2048, NOSHADOWS=4096, NODECALS=8192, NOCHOP=16384, HITBOX=32768 })
enum("MAT_", { ANTLION=65, BLOODYFLESH=66, CONCRETE=67, DIRT=68, EGGSHELL=69, FLESH=70, GRATE=71, ALIENFLESH=72, CLIP=73, SNOW=74, PLASTIC=76, METAL=77, SAND=78, FOLIAGE=79, COMPUTER=80, SLOSH=83, TILE=84, GRASS=85, VENT=86, WOOD=87, DEFAULT=88, GLASS=89, WARPSHIELD=90 })
enum("USE_", { OFF=0, ON=1, SET=2, TOGGLE=3 })
SIMPLE_USE, CONTINUOUS_USE, ONOFF_USE, DIRECTIONAL_USE = 3, 0, 1, 2
enum("TRANSMIT_", { ALWAYS=0, NEVER=1, PVS=2 })
enum("OBS_MODE_", { NONE=0, DEATHCAM=1, FREEZECAM=2, FIXED=3, IN_EYE=4, CHASE=5, ROAMING=6 })
enum("PLAYER_", { IDLE=0, WALK=1, JUMP=2, SUPERJUMP=3, DIE=4, ATTACK1=5, IN_VEHICLE=6, RELOAD=7, START_AIMING=8, LEAVE_AIMING=9 })
enum("PLAYERANIMEVENT_", { ATTACK_PRIMARY=0, ATTACK_SECONDARY=1, ATTACK_GRENADE=2, RELOAD=3, RELOAD_LOOP=4, RELOAD_END=5, JUMP=6, SWIM=7, DIE=8, FLINCH_CHEST=9, FLINCH_HEAD=10, FLINCH_LEFTARM=11, FLINCH_RIGHTARM=12, FLINCH_LEFTLEG=13, FLINCH_RIGHTLEG=14, DOUBLEJUMP=15, CANCEL=16, SPAWN=17, SNAP_YAW=18, CUSTOM=19, CUSTOM_GESTURE=20, CUSTOM_SEQUENCE=21, CUSTOM_GESTURE_SEQUENCE=22, CANCEL_RELOAD=23 })
enum("GESTURE_SLOT_", { ATTACK_AND_RELOAD=0, GRENADE=1, JUMP=2, SWIM=3, FLINCH=4, VCD=5, CUSTOM=6 })
enum("BLOOD_COLOR_", { RED=0, YELLOW=1, GREEN=2, MECH=3, ANTLION=4, ZOMBIE=5, ANTLION_WORKER=6 })
DONT_BLEED = -1
enum("TEAM_", { CONNECTING=0, UNASSIGNED=1001, SPECTATOR=1002 })
enum("BOX_", { FRONT=0, BACK=1, RIGHT=2, LEFT=3, TOP=4, BOTTOM=5 })
enum("PATTACH_", { ABSORIGIN=0, ABSORIGIN_FOLLOW=1, CUSTOMORIGIN=2, POINT=3, POINT_FOLLOW=4, WORLDORIGIN=5, ROOTBONE_FOLLOW=6 })
-- (lo que oyen los NPCs: los tipos de sonido de la IA de Source; VJ Base arma con ellos sus intereses)
enum("SOUND_", { NONE=0, COMBAT=1, WORLD=2, PLAYER=4, DANGER=8, BULLET_IMPACT=16, CARCASS=32, MEAT=64, GARBAGE=128, THUMPER=256, BUGBAIT=512, PHYSICS_DANGER=1024, DANGER_SNIPERONLY=2048, MOVE_AWAY=4096, PLAYER_VEHICLE=8192, READINESS_LOW=16384, READINESS_MEDIUM=32768, READINESS_HIGH=65536, CONTEXT_FROM_SNIPER=1048576, CONTEXT_GUNFIRE=2097152, CONTEXT_MORTAR=4194304, CONTEXT_COMBINE_ONLY=8388608, CONTEXT_REACT_TO_SOURCE=16777216, CONTEXT_EXPLOSION=33554432, CONTEXT_EXCLUDE_COMBINE=67108864, CONTEXT_DANGER_APPROACH=134217728, CONTEXT_ALLIES_ONLY=268435456, CONTEXT_PLAYER_VEHICLE=536870912 })
ALL_SOUNDS = 0x7FFFFFFF
enum("SCHED_", { NONE=0, IDLE_STAND=1, IDLE_WALK=2, IDLE_WANDER=3, WAKE_ANGRY=4, ALERT_FACE=5, CHASE_ENEMY=17, RUN_FROM_ENEMY=32, MELEE_ATTACK1=41, RANGE_ATTACK1=43, FORCED_GO=71, FORCED_GO_RUN=72, TARGET_CHASE=19 })
enum("NPC_STATE_", { INVALID=-1, NONE=0, IDLE=1, ALERT=2, COMBAT=3, SCRIPT=4, PLAYDEAD=5, PRONE=6, DEAD=7 })
enum("D_", { ER=0, HT=1, FR=2, LI=3, NU=4 })
enum("CAP_", { SIMPLE_RADIUS_DAMAGE=2147483648, MOVE_GROUND=1, MOVE_JUMP=2, MOVE_FLY=4, MOVE_CLIMB=8, MOVE_SHOOT=64, SKIP_NAV_GROUND_CHECK=128, USE=256, AUTO_DOORS=1024, OPEN_DOORS=2048, TURN_HEAD=4096, WEAPON_RANGE_ATTACK1=8192, WEAPON_RANGE_ATTACK2=16384, WEAPON_MELEE_ATTACK1=32768, WEAPON_MELEE_ATTACK2=65536, INNATE_RANGE_ATTACK1=131072, INNATE_RANGE_ATTACK2=262144, INNATE_MELEE_ATTACK1=524288, INNATE_MELEE_ATTACK2=1048576, USE_WEAPONS=2097152, ANIMATEDFACE=8388608, USE_SHOT_REGULATOR=16777216, FRIENDLY_DMG_IMMUNE=33554432, SQUAD=67108864, DUCK=134217728, NO_HIT_PLAYER=268435456, AIM_GUN=536870912, NO_HIT_SQUADMATES=1073741824 })
enum("CLASS_", { NONE=0, PLAYER=1, PLAYER_ALLY=2, PLAYER_ALLY_VITAL=3, ANTLION=4, BARNACLE=5, BULLSEYE=6, CITIZEN_PASSIVE=7, CITIZEN_REBEL=8, COMBINE=9, COMBINE_GUNSHIP=10, CONSCRIPT=11, HEADCRAB=12, MANHACK=13, METROPOLICE=14, MILITARY=15, SCANNER=16, STALKER=17, VORTIGAUNT=18, ZOMBIE=19, PROTOSNIPER=20, MISSILE=21, FLARE=22, EARTH_FAUNA=23, HACKED_ROLLERMINE=24, COMBINE_HUNTER=25 })
enum("SF_", { NPC_WAIT_TILL_SEEN=1, NPC_GAG=2, NPC_FALL_TO_GROUND=4, NPC_DROP_HEALTHKIT=8, NPC_START_EFFICIENT=16, NPC_WAIT_FOR_SCRIPT=128, NPC_LONG_RANGE=256, NPC_FADE_CORPSE=512, NPC_ALWAYSTHINK=1024, NPC_TEMPLATE=2048, NPC_NO_WEAPON_DROP=8192, PHYSPROP_MOTIONDISABLED=8, PHYSPROP_PREVENT_PICKUP=512, PHYSPROP_START_ASLEEP=1, CITIZEN_RANDOM_HEAD=262144, CITIZEN_MEDIC=131072, CITIZEN_NOT_COMMANDABLE=1048576 })
enum("EFL_", { KILLME=1, DORMANT=2, NOCLIP_ACTIVE=4, SETTING_UP_BONES=8, KEEP_ON_RECREATE_ENTITIES=16, DIRTY_SHADOWUPDATE=32, NOTIFY=64, FORCE_CHECK_TRANSMIT=128, BOT_FROZEN=256, SERVER_ONLY=512, NO_AUTO_EDICT_ATTACH=1024, NO_THINK_FUNCTION=4194304, NO_GAME_PHYSICS_SIMULATION=8388608, NO_DAMAGE_FORCES=2147483648, IN_SKYBOX=131072, USE_PARTITION_WHEN_NOT_SOLID=262144, TOUCHING_FLUID=524288 })
enum("FVPHYSICS_", { CONSTRAINT_STATIC=1, DMG_DISSOLVE=2, DMG_SLICE=4, HEAVY_OBJECT=8, MULTIOBJECT_ENTITY=16, NO_IMPACT_DMG=32, NO_NPC_IMPACT_DMG=64, NO_PLAYER_PICKUP=128, NO_SELF_COLLISIONS=256, PART_OF_RAGDOLL=512, PENETRATING=1024, PLAYER_HELD=2048, WAS_THROWN=4096 })
enum("BLEND_", { ZERO=0, ONE=1, DST_COLOR=2, ONE_MINUS_DST_COLOR=3, SRC_ALPHA=4, ONE_MINUS_SRC_ALPHA=5, DST_ALPHA=6, ONE_MINUS_DST_ALPHA=7, SRC_ALPHA_SATURATE=8, SRC_COLOR=9, ONE_MINUS_SRC_COLOR=10 })
enum("BLENDFUNC_", { ADD=0, SUBTRACT=1, REVERSE_SUBTRACT=2, MIN=3, MAX=4 })
enum("STENCIL_", { NEVER=1, LESS=2, EQUAL=3, LESSEQUAL=4, GREATER=5, NOTEQUAL=6, GREATEREQUAL=7, ALWAYS=8, KEEP=1, ZERO=2, REPLACE=3, INCRSAT=4, DECRSAT=5, INVERT=6, INCR=7, DECR=8 })
enum("MATERIAL_", { LINES=1, LINE_STRIP=2, LINE_LOOP=3, POINTS=4, TRIANGLES=5, TRIANGLE_STRIP=6, QUADS=7, POLYGON=8, CULLMODE_CCW=0, CULLMODE_CW=1, FOG_NONE=0, FOG_LINEAR=1, FOG_LINEAR_BELOW_FOG_Z=2, LIGHT_DISABLE=0, LIGHT_POINT=1, LIGHT_DIRECTIONAL=2, LIGHT_SPOT=3, RT_DEPTH_SEPARATE=1, RT_DEPTH_SHARED=0, RT_DEPTH_NONE=2, RT_DEPTH_ONLY=3 })
enum("TEXFILTER_", { NONE=0, POINT=1, LINEAR=2, ANISOTROPIC=3 })
TEXFILTER = TEXFILTER or { NONE=0, POINT=1, LINEAR=2, ANISOTROPIC=3 }
enum("RT_SIZE_", { NO_CHANGE=0, DEFAULT=1, PICMIP=2, HDR=3, FULL_FRAME_BUFFER=4, OFFSCREEN=5, FULL_FRAME_BUFFER_ROUNDED_UP=6, REPLAY_SCREENSHOT=7, LITERAL=8, LITERAL_PICMIP=9 })
enum("IMAGE_FORMAT_", { DEFAULT=-1, RGBA8888=0, ABGR8888=1, RGB888=2, BGR888=3, RGB565=4, ARGB8888=11, BGRA8888=12, RGBA16161616=24, RGBA16161616F=25 })
enum("NAV_", { MESH_INVALID=0, MESH_CROUCH=1, MESH_JUMP=2, MESH_PRECISE=4, MESH_NO_JUMP=8, MESH_STOP=16, MESH_RUN=32, MESH_WALK=64, MESH_AVOID=128, MESH_TRANSIENT=256, MESH_DONT_HIDE=512, MESH_STAND=1024, MESH_NO_HOSTAGES=2048, MESH_STAIRS=4096, MESH_NO_MERGE=8192, MESH_OBSTACLE_TOP=16384, MESH_CLIFF=32768, MESH_FUNC_COST=536870912, MESH_HAS_ELEVATOR=1073741824, MESH_NAV_BLOCKER=2147483648, NORTH=0, EAST=1, SOUTH=2, WEST=3 })
enum("KEY_", { NONE=0, ["0"]=1, ["1"]=2, ["2"]=3, ["3"]=4, ["4"]=5, ["5"]=6, ["6"]=7, ["7"]=8, ["8"]=9, ["9"]=10, A=11, B=12, C=13, D=14, E=15, F=16, G=17, H=18, I=19, J=20, K=21, L=22, M=23, N=24, O=25, P=26, Q=27, R=28, S=29, T=30, U=31, V=32, W=33, X=34, Y=35, Z=36,
  PAD_0=37, PAD_1=38, PAD_2=39, PAD_3=40, PAD_4=41, PAD_5=42, PAD_6=43, PAD_7=44, PAD_8=45, PAD_9=46, PAD_DIVIDE=47, PAD_MULTIPLY=48, PAD_MINUS=49, PAD_PLUS=50, PAD_ENTER=51, PAD_DECIMAL=52,
  LBRACKET=53, RBRACKET=54, SEMICOLON=55, APOSTROPHE=56, BACKQUOTE=57, COMMA=58, PERIOD=59, SLASH=60, BACKSLASH=61, MINUS=62, EQUAL=63, ENTER=64, SPACE=65, BACKSPACE=66, TAB=67, CAPSLOCK=68, NUMLOCK=69, ESCAPE=70, SCROLLLOCK=71,
  INSERT=72, DELETE=73, HOME=74, END=75, PAGEUP=76, PAGEDOWN=77, BREAK=78, LSHIFT=79, RSHIFT=80, LALT=81, RALT=82, LCONTROL=83, RCONTROL=84, LWIN=85, RWIN=86, APP=87, UP=88, LEFT=89, DOWN=90, RIGHT=91,
  F1=92, F2=93, F3=94, F4=95, F5=96, F6=97, F7=98, F8=99, F9=100, F10=101, F11=102, F12=103, CAPSLOCKTOGGLE=104, NUMLOCKTOGGLE=105, SCROLLLOCKTOGGLE=106, FIRST=0, COUNT=107 })
enum("MOUSE_", { FIRST=107, LEFT=107, RIGHT=108, MIDDLE=109, ["4"]=110, ["5"]=111, WHEEL_UP=112, WHEEL_DOWN=113, LAST=113, COUNT=7 })
enum("BUTTON_CODE_", { INVALID=-1, NONE=0, LAST=171, COUNT=172 })
enum("JOYSTICK_", { FIRST=114, FIRST_BUTTON=114, LAST_BUTTON=145, FIRST_POV_BUTTON=146, LAST_POV_BUTTON=149, FIRST_AXIS_BUTTON=150, LAST_AXIS_BUTTON=161, LAST=161 })
FILL, LEFT, RIGHT, TOP, BOTTOM, NODOCK = 1, 2, 3, 4, 5, 0
HUD_PRINTNOTIFY, HUD_PRINTCONSOLE, HUD_PRINTTALK, HUD_PRINTCENTER = 1, 2, 3, 4
SND_NOFLAGS, SND_CHANGE_VOL, SND_CHANGE_PITCH, SND_STOP, SND_SPAWNING, SND_DELAY, SND_STOP_LOOPING, SND_SHOULDPAUSE, SND_IGNORE_PHONEMES, SND_IGNORE_NAME, SND_DO_NOT_OVERWRITE_EXISTING_ON_CHANNEL = 0, 1, 2, 4, 8, 16, 32, 128, 256, 512, 1024
WEAPON_PROFICIENCY_POOR, WEAPON_PROFICIENCY_AVERAGE, WEAPON_PROFICIENCY_GOOD, WEAPON_PROFICIENCY_VERY_GOOD, WEAPON_PROFICIENCY_PERFECT = 0, 1, 2, 3, 4
ANIMATION_NONE = 0
-- las ACT_ (cientos): las que más usan los addons con su número; las demás dan un número fijo distinto para cada nombre
enum("ACT_", { INVALID=-1, RESET=0, IDLE=1, TRANSITION=2, COVER=3, COVER_MED=4, COVER_LOW=5, WALK=6, WALK_AIM=7, WALK_CROUCH=8, WALK_CROUCH_AIM=9, RUN=10, RUN_AIM=11, RUN_CROUCH=12, RUN_CROUCH_AIM=13, RUN_PROTECTED=14, SCRIPT_CUSTOM_MOVE=15,
  RANGE_ATTACK1=16, RANGE_ATTACK2=17, RANGE_ATTACK1_LOW=18, RANGE_ATTACK2_LOW=19, DIESIMPLE=20, DIEBACKWARD=21, DIEFORWARD=22, DIEVIOLENT=23, DIERAGDOLL=24, FLY=25, HOVER=26, GLIDE=27, SWIM=28, JUMP=29, HOP=30, LEAP=31, LAND=32, CLIMB_UP=33, CLIMB_DOWN=34, CLIMB_DISMOUNT=35,
  SHIPLADDER_UP=36, SHIPLADDER_DOWN=37, STRAFE_LEFT=38, STRAFE_RIGHT=39, ROLL_LEFT=40, ROLL_RIGHT=41, TURN_LEFT=42, TURN_RIGHT=43, CROUCH=44, CROUCHIDLE=45, STAND=46, USE=47, SIGNAL1=52, SIGNAL2=53, SIGNAL3=54, MELEE_ATTACK1=62, MELEE_ATTACK2=63,
  VM_DRAW=171, VM_HOLSTER=172, VM_IDLE=173, VM_FIDGET=174, VM_PULLBACK=175, VM_PULLBACK_HIGH=176, VM_PULLBACK_LOW=177, VM_THROW=178, VM_PULLPIN=179, VM_PRIMARYATTACK=180, VM_SECONDARYATTACK=181, VM_RELOAD=182, VM_DRYFIRE=183, VM_HITLEFT=184, VM_HITLEFT2=185, VM_HITRIGHT=186, VM_HITRIGHT2=187, VM_HITCENTER=188, VM_HITCENTER2=189, VM_MISSLEFT=190, VM_MISSLEFT2=191, VM_MISSRIGHT=192, VM_MISSRIGHT2=193, VM_MISSCENTER=194, VM_MISSCENTER2=195, VM_HAULBACK=196, VM_SWINGHARD=197, VM_SWINGMISS=198, VM_SWINGHIT=199, VM_IDLE_TO_LOWERED=200, VM_IDLE_LOWERED=201, VM_LOWERED_TO_IDLE=202, VM_RECOIL1=203, VM_RECOIL2=204, VM_RECOIL3=205, VM_PICKUP=206, VM_RELEASE=207,
  VM_DEPLOY=1817, VM_DEPLOYED=1818, VM_IDLE_EMPTY=1819, VM_PRIMARYATTACK_EMPTY=1820, VM_RELOAD_EMPTY=1821, VM_DRAW_EMPTY=1822, VM_SPRINT_IDLE=430, VM_SPRINT_ENTER=429, VM_SPRINT_LEAVE=431,
  SHOTGUN_RELOAD_START=267, SHOTGUN_RELOAD_FINISH=268, SHOTGUN_PUMP=269,
  HL2MP_IDLE=1779, HL2MP_WALK=1780, HL2MP_RUN=1781, HL2MP_IDLE_CROUCH=1782, HL2MP_WALK_CROUCH=1783, HL2MP_GESTURE_RANGE_ATTACK=1784, HL2MP_GESTURE_RELOAD=1785, HL2MP_JUMP=1786, HL2MP_SWIM=1787, HL2MP_SIT=1788,
  GMOD_GESTURE_AGREE=1610, GMOD_GESTURE_BECON=1611, GMOD_GESTURE_BOW=1612, GMOD_GESTURE_DISAGREE=1613, GMOD_TAUNT_SALUTE=1614, GMOD_GESTURE_WAVE=1615, GMOD_TAUNT_PERSISTENCE=1616, GMOD_TAUNT_MUSCLE=1617, GMOD_TAUNT_LAUGH=1618, GMOD_GESTURE_POINT=1619, GMOD_TAUNT_CHEER=1620, GMOD_TAUNT_ROBOT=1641, GMOD_TAUNT_DANCE=1642, GMOD_GESTURE_ITEM_GIVE=1643, GMOD_GESTURE_ITEM_DROP=1644, GMOD_GESTURE_ITEM_PLACE=1645, GMOD_GESTURE_ITEM_THROW=1646, GMOD_GESTURE_MELEE_SHOVE_2HAND=1647, GMOD_GESTURE_MELEE_SHOVE_1HAND=1648, GMOD_GESTURE_TAUNT_ZOMBIE=1649, GMOD_SHOWOFF_STAND_01=1650,
  MP_STAND_IDLE=1004, MP_CROUCH_IDLE=1006, MP_RUN=1015, MP_WALK=1013, MP_JUMP=1021, MP_SWIM=1025, MP_ATTACK_STAND_PRIMARYFIRE=1056, MP_ATTACK_CROUCH_PRIMARYFIRE=1057, MP_RELOAD_STAND=1062, MP_RELOAD_CROUCH=1066, MP_GESTURE_FLINCH_CHEST=1229 })

-- ---------- string ----------
function string.Explode(sep, s, pat)
  local r, i = {}, 1
  if sep == "" then for c = 1, #s do r[c] = string.sub(s, c, c) end return r end
  local n = 1
  while true do
    local a, b = string.find(s, sep, i, not pat)
    if not a then r[n] = string.sub(s, i); break end
    r[n] = string.sub(s, i, a - 1); n = n + 1; i = b + 1
  end
  return r
end
function string.Split(s, sep) return string.Explode(sep, s) end
function string.Implode(sep, t) return table.concat(t, sep) end
function string.Trim(s, c) c = c and string.PatternSafe(c) or "%s"; return (string.match(s, "^" .. c .. "*(.-)" .. c .. "*$")) or s end
function string.TrimLeft(s, c) c = c and string.PatternSafe(c) or "%s"; return (string.gsub(s, "^" .. c .. "*", "")) end
function string.TrimRight(s, c) c = c and string.PatternSafe(c) or "%s"; return (string.gsub(s, c .. "*$", "")) end
function string.StartWith(s, p) return string.sub(s, 1, #p) == p end
string.StartsWith = string.StartWith
function string.EndsWith(s, p) return p == "" or string.sub(s, -#p) == p end
function string.Left(s, n) return string.sub(s, 1, n) end
function string.Right(s, n) return string.sub(s, -n) end
function string.SetChar(s, k, v) return string.sub(s, 1, k - 1) .. v .. string.sub(s, k + 1) end
function string.GetChar(s, k) return string.sub(s, k, k) end
function string.PatternSafe(s) return (string.gsub(s, "[%-%.%+%[%]%(%)%$%^%%%?%*]", "%%%0")) end
function string.Replace(s, a, b) local r, i = "", 1; if a == "" then return s end
  while true do local x, y = string.find(s, a, i, true); if not x then return r .. string.sub(s, i) end r = r .. string.sub(s, i, x - 1) .. b; i = y + 1 end end
function string.ToTable(s) local t = {}; for i = 1, #s do t[i] = string.sub(s, i, i) end return t end
function string.Comma(n, sep) sep = sep or ","; local s = tostring(n); local k
  repeat s, k = string.gsub(s, "^(-?%d+)(%d%d%d)", "%1" .. sep .. "%2") until k == 0; return s end
function string.NiceSize(n) n = tonumber(n) or 0; if n <= 0 then return "0" end if n < 1024 then return n .. " Bytes" end
  if n < 1048576 then return math.Round(n / 1024, 2) .. " KB" end if n < 1073741824 then return math.Round(n / 1048576, 2) .. " MB" end return math.Round(n / 1073741824, 2) .. " GB" end
function string.NiceTime(s) s = tonumber(s) or 0; if s < 60 then return math.floor(s) .. " seconds" end if s < 3600 then return math.floor(s / 60) .. " minutes" end if s < 86400 then return math.floor(s / 3600) .. " hours" end return math.floor(s / 86400) .. " days" end
function string.FormattedTime(s, fmt) s = tonumber(s) or 0; local h = math.floor(s / 3600); local m = math.floor((s / 60) % 60); local ss = math.floor(s % 60); local ms = math.floor((s - math.floor(s)) * 100)
  if fmt then return string.format(fmt, m, ss, ms) end return { h = h, m = m, s = ss, ms = ms } end
function string.ToMinutesSeconds(s) local t = string.FormattedTime(s); return string.format("%02i:%02i", t.m + t.h * 60, t.s) end
function string.ToMinutesSecondsMilliseconds(s) local t = string.FormattedTime(s); return string.format("%02i:%02i:%02i", t.m + t.h * 60, t.s, t.ms) end
function string.GetExtensionFromFilename(p) return string.match(p, "%.([^%./\\]+)$") end
function string.StripExtension(p) return (string.match(p, "^(.+)%.[^%./\\]+$")) or p end
function string.GetPathFromFilename(p) return (string.match(p, "^(.*[/\\])[^/\\]-$")) or "" end
function string.GetFileFromFilename(p) return (string.match(p, "[/\\]?([^/\\]*)$")) or p end
function string.JavascriptSafe(s) return (string.gsub(string.gsub(string.gsub(s, "\\", "\\\\"), "\n", "\\n"), "'", "\\'")) end
function string.IsValid(s) return type(s) == "string" and s ~= "" end
function string.Interpolate(s, t) return (string.gsub(s, "{([%w_]+)}", function(k) local v = t[k]; return v ~= nil and tostring(v) or "{" .. k .. "}" end)) end
function string.CardinalToOrdinal(n) local d = n % 10; local dd = n % 100; if dd >= 11 and dd <= 13 then return n .. "th" end return n .. (d == 1 and "st" or d == 2 and "nd" or d == 3 and "rd" or "th") end
function string.FromColor(c) return string.format("%i %i %i %i", c.r, c.g, c.b, c.a) end
function string.ToColor(s) local r, g, b, a = string.match(s, "(%d+) (%d+) (%d+) (%d+)"); return Color(tonumber(r) or 255, tonumber(g) or 255, tonumber(b) or 255, tonumber(a) or 255) end
function string.Count(s, p) local _, n = string.gsub(s, string.PatternSafe(p), ""); return n end
function string.utf8len(s) local _, n = string.gsub(s, "[^\128-\191]", ""); return n end
STNDRD = string.CardinalToOrdinal

-- ---------- table ----------
function table.Count(t) local n = 0; for _ in pairs(t) do n = n + 1 end return n end
function table.HasValue(t, v) for _, x in pairs(t) do if x == v then return true end end return false end
function table.KeyFromValue(t, v) for k, x in pairs(t) do if x == v then return k end end end
function table.KeysFromValue(t, v) local r = {}; for k, x in pairs(t) do if x == v then r[#r + 1] = k end end return r end
function table.RemoveByValue(t, v) for k, x in ipairs(t) do if x == v then table.remove(t, k); return k end end for k, x in pairs(t) do if x == v then t[k] = nil; return k end end return false end
function table.IsEmpty(t) return next(t) == nil end
function table.Empty(t) for k in pairs(t) do t[k] = nil end end
function table.Copy(t, seen) if type(t) ~= "table" then return t end seen = seen or {}; if seen[t] then return seen[t] end
  local r = {}; seen[t] = r; setmetatable(r, getmetatable(t))
  for k, v in pairs(t) do if type(v) == "table" then r[k] = table.Copy(v, seen) elseif isvector(v) then r[k] = Vector(v) elseif isangle(v) then r[k] = Angle(v) else r[k] = v end end
  return r end
function table.CopyFromTo(a, b) table.Empty(b); table.Merge(b, a) end
function table.Merge(a, b, forzar) for k, v in pairs(b) do if type(v) == "table" and type(a[k]) == "table" and not forzar then table.Merge(a[k], v) else a[k] = v end end return a end
function table.Add(a, b) if type(b) ~= "table" then return a end for _, v in pairs(b) do a[#a + 1] = v end return a end
function table.Inherit(t, base) for k, v in pairs(base) do if t[k] == nil then t[k] = v end end t.BaseClass = base; return t end
function table.GetKeys(t) local r = {}; for k in pairs(t) do r[#r + 1] = k end return r end
function table.ClearKeys(t, guardar) local r = {}; for k, v in pairs(t) do r[#r + 1] = v; if guardar and type(v) == "table" then v.__key = k end end return r end
function table.Random(t) local n = table.Count(t); if n == 0 then return nil end local i = math.random(1, n); for k, v in pairs(t) do i = i - 1; if i == 0 then return v, k end end end
function table.Shuffle(t) for i = #t, 2, -1 do local j = math.random(i); t[i], t[j] = t[j], t[i] end return t end
function table.Reverse(t) local r = {}; local n = #t; for i = 1, n do r[i] = t[n - i + 1] end return r end
function table.Flip(t) local r = {}; for k, v in pairs(t) do r[v] = k end return r end
function table.GetFirstKey(t) return (next(t)) end
function table.GetFirstValue(t) local _, v = next(t); return v end
function table.GetLastKey(t) local k = #t; if k > 0 then return k end for x in pairs(t) do k = x end return k end
function table.GetLastValue(t) return t[table.GetLastKey(t)] end
function table.GetWinningKey(t) local mk, mv; for k, v in pairs(t) do if mv == nil or v > mv then mk, mv = k, v end end return mk end
function table.FindNext(t, v) local f = false; for _, x in ipairs(t) do if f then return x end if x == v then f = true end end return t[1] end
function table.FindPrev(t, v) local p = t[#t]; for _, x in ipairs(t) do if x == v then return p end p = x end return t[#t] end
function table.SortByKey(t, desc) local r = table.GetKeys(t); table.sort(r, function(a, b) if desc then return t[a] < t[b] end return t[a] > t[b] end) return r end
function table.SortByMember(t, m, asc) table.sort(t, function(a, b) if asc then return a[m] < b[m] end return a[m] > b[m] end) end
function table.SortDesc(t) table.sort(t, function(a, b) return a > b end) return t end
function table.MemberValuesFromKey(t, k) local r = {}; for _, v in pairs(t) do r[#r + 1] = v[k] end return r end
function table.LowerKeyNames(t) local r = {}; for k, v in pairs(t) do if type(k) == "string" then k = string.lower(k) end if type(v) == "table" then v = table.LowerKeyNames(v) end r[k] = v end return r end
function table.ForceInsert(t, v) t = t or {}; t[#t + 1] = v; return t end
function table.Sanitise(t) return t end
function table.DeSanitise(t) return t end
function table.ToString(t, nombre, lindo) local function s(x, n) if type(x) == "table" then local p = {}; for k, v in pairs(x) do p[#p + 1] = (type(k) == "string" and k .. " = " or "[" .. tostring(k) .. "] = ") .. s(v, n + 1) end return "{" .. table.concat(p, ", ") .. "}" end if type(x) == "string" then return string.format("%q", x) end return tostring(x) end
  return (nombre and nombre .. " = " or "") .. s(t, 0) end
function table.IsSequential(t) local i = 0; for _ in pairs(t) do i = i + 1; if t[i] == nil then return false end end return true end
function table.Pack(...) return { n = select("#", ...), ... } end
table.unpack = table.unpack or unpack
table.getn = table.getn or function(t) return #t end
function table.Inherit2(t, b) return table.Inherit(t, b) end

-- ---------- math ----------
math.Max, math.Min = math.max, math.min
function math.Clamp(v, a, b) return math.min(math.max(v, a), b) end
function math.Round(n, d) local m = 10 ^ (d or 0); return math.floor(n * m + 0.5) / m end
function math.Truncate(n, d) local m = 10 ^ (d or 0); return (n < 0 and math.ceil or math.floor)(n * m) / m end
function math.Approach(c, t, d) d = math.abs(d); if c < t then return math.min(c + d, t) elseif c > t then return math.max(c - d, t) end return t end
function math.NormalizeAngle(a) return (a + 180) % 360 - 180 end
function math.AngleDifference(a, b) local d = math.NormalizeAngle(a - b); if d < 180 then return d end return d - 360 end
function math.ApproachAngle(c, t, d) local x = math.AngleDifference(t, c); if x > d then return c + d elseif x < -d then return c - d end return t end
function math.Rand(a, b) return a + (b - a) * math.random() end
function math.Dist(x1, y1, x2, y2) return math.sqrt((x2 - x1) ^ 2 + (y2 - y1) ^ 2) end
math.Distance = math.Dist
function math.DistanceSqr(x1, y1, x2, y2) return (x2 - x1) ^ 2 + (y2 - y1) ^ 2 end
function math.Remap(v, a, b, c, d) return c + (d - c) * ((v - a) / (b - a)) end
function math.TimeFraction(a, b, c) return (c - a) / (b - a) end
function math.EaseInOut(f, ei, eo) if f == 0 or f == 1 then return f end return f * f * (3 - 2 * f) end
function math.BinToInt(s) return tonumber(s, 2) end
function math.IntToBin(n) local s = ""; n = math.floor(n); repeat s = (n % 2) .. s; n = math.floor(n / 2) until n == 0; return s end
function math.SnapTo(n, m) return math.floor(n / m + 0.5) * m end
function math.IsNearlyEqual(a, b, t) return math.abs(a - b) <= (t or 1e-7) end
function math.CHSpline(t, p0, m0, p1, m1) local t2, t3 = t * t, t * t * t; return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1 end
function math.CalcBSplineN() return 0 end
function math.BSplinePoint(t, pts) return pts[1] end
math.ease = math.ease or {}
for _, n in ipairs({ "InSine", "OutSine", "InOutSine", "InQuad", "OutQuad", "InOutQuad", "InCubic", "OutCubic", "InOutCubic", "InQuart", "OutQuart", "InOutQuart", "InQuint", "OutQuint", "InOutQuint", "InExpo", "OutExpo", "InOutExpo", "InCirc", "OutCirc", "InOutCirc", "InBack", "OutBack", "InOutBack", "InElastic", "OutElastic", "InOutElastic", "InBounce", "OutBounce", "InOutBounce" }) do
  local p = string.find(n, "InOut") and 3 or string.find(n, "In") == 1 and 1 or 2
  math.ease[n] = function(x) if p == 1 then return x * x elseif p == 2 then return 1 - (1 - x) * (1 - x) end return x < 0.5 and 2 * x * x or 1 - (-2 * x + 2) ^ 2 / 2 end
end

-- ---------- globales de util.lua ----------
function Lerp(t, a, b) return a + (b - a) * t end
function isstring(x) return type(x) == "string" end
function isnumber(x) return type(x) == "number" end
function istable(x) return type(x) == "table" end
function isfunction(x) return type(x) == "function" end
function isbool(x) return type(x) == "boolean" end
function isentity(x) return TypeID(x) == TYPE_ENTITY end
IsEntity = isentity
function isvector(x) return TypeID(x) == TYPE_VECTOR end
function isangle(x) return TypeID(x) == TYPE_ANGLE end
function ismatrix(x) return TypeID(x) == TYPE_MATRIX end
function ispanel(x) return TypeID(x) == TYPE_PANEL end
function IsTableOfEntitiesValid(t) for _, e in pairs(t) do if not IsValid(e) then return false end end return true end
function tobool(v) if v == nil or v == false or v == 0 or v == "0" or v == "false" or v == "" then return false end return true end
util.tobool = tobool
function Either(c, a, b) if c then return a end return b end
function AngleRand(a, b) return Angle(math.Rand(a or -90, b or 90), math.Rand(a or -180, b or 180), math.Rand(a or -180, b or 180)) end
function ColorRand(alfa) return Color(math.random(0, 255), math.random(0, 255), math.random(0, 255), alfa and math.random(0, 255) or 255) end
function IsFriendEntityName(n) return n == "npc_alyx" or n == "npc_barney" or n == "npc_citizen" or n == "npc_dog" or n == "npc_eli" or n == "npc_kleiner" or n == "npc_monk" or n == "npc_mossman" or n == "npc_vortigaunt" or n == "npc_breen" or n == "npc_gman" end
function IsEnemyEntityName(n) return not IsFriendEntityName(n) and string.sub(n or "", 1, 4) == "npc_" end
function ValidPanel(p) return IsValid(p) end
function PrintTable(t, ind, hechos)
  ind = ind or 0; hechos = hechos or {}; hechos[t] = true
  local ks = table.GetKeys(t); table.sort(ks, function(a, b) return tostring(a) < tostring(b) end)
  for _, k in ipairs(ks) do local v = t[k]
    if type(v) == "table" and not hechos[v] then hechos[v] = true; Msg(string.rep("\t", ind) .. tostring(k) .. ":\n"); PrintTable(v, ind + 2, hechos)
    else Msg(string.rep("\t", ind) .. tostring(k) .. "\t=\t" .. tostring(v) .. "\n") end end
end
local function ordenados(t, f) local ks = {}; for k in pairs(t) do ks[#ks + 1] = k end; table.sort(ks, f); local i = 0
  return function() i = i + 1; local k = ks[i]; if k ~= nil then return k, t[k] end end end
function SortedPairs(t, desc) return ordenados(t, function(a, b) if type(a) ~= type(b) then a, b = tostring(a), tostring(b) end if desc then return a > b end return a < b end) end
function SortedPairsByValue(t, desc) return ordenados(t, function(a, b) local x, y = t[a], t[b]; if desc then return x > y end return x < y end) end
function SortedPairsByMemberValue(t, m, desc) return ordenados(t, function(a, b) local x, y = t[a][m], t[b][m]; if desc then return x > y end return x < y end) end
function RandomPairs(t) local ks = table.Shuffle(table.GetKeys(t)); local i = 0; return function() i = i + 1; local k = ks[i]; if k ~= nil then return k, t[k] end end end
function AccessorFunc(t, campo, nombre, forzar)
  t["Get" .. nombre] = function(s) return s[campo] end
  if forzar == FORCE_STRING then t["Set" .. nombre] = function(s, v) s[campo] = tostring(v) end return end
  if forzar == FORCE_NUMBER then t["Set" .. nombre] = function(s, v) s[campo] = tonumber(v) end return end
  if forzar == FORCE_BOOL then t["Set" .. nombre] = function(s, v) s[campo] = tobool(v) end return end
  t["Set" .. nombre] = function(s, v) s[campo] = v end
end
FORCE_STRING, FORCE_NUMBER, FORCE_BOOL, FORCE_ANGLE, FORCE_COLOR, FORCE_VECTOR = 1, 2, 3, 4, 5, 6
function TimedSin(f, mn, mx, off) return math.sin(f * math.pi * 2 * CurTime() + (off or 0)) * (mx - mn) * 0.5 + (mx + mn) * 0.5 end
function TimedCos(f, mn, mx, off) return math.cos(f * math.pi * 2 * CurTime() + (off or 0)) * (mx - mn) * 0.5 + (mx + mn) * 0.5 end
function UTIL_IsUselessModel(m) m = string.lower(m or ""); return m == "" or string.find(m, "_gesture") ~= nil or string.find(m, "_anim") ~= nil or string.find(m, "_shared") ~= nil end
function IsUselessModel(m) return UTIL_IsUselessModel(m) end
function Model(m) return m end
function Sound(s) return s end
function OrderVectors(a, b) local lo = Vector(math.min(a.x, b.x), math.min(a.y, b.y), math.min(a.z, b.z)); local hi = Vector(math.max(a.x, b.x), math.max(a.y, b.y), math.max(a.z, b.z)); a:Set(lo); b:Set(hi) end
-- (CompileFile: el archivo compilado con su propio entorno —setfenv le pone otro, como los idiomas de Murder—; si no se puede leer, como antes)
function CompileFile(r) local s = file.Read(r, "LUA") if s then local f = CompileString(s, r, false) if type(f) == "function" then return f end end return function() return include(r) end end
function DOF_Kill() end function DOF_Start() end
function ScreenScale(n) return n * (ScrW() / 640) end
function ScreenScaleH(n) return n * (ScrH() / 480) end
SScale = ScreenScale
function DebugInfo() end
function DamageInfo2() return DamageInfo() end
function GetConVar_Internal(n) return GetConVar(n) end
function PrecacheParticleSystem() end
function ParticleEffect(n, p, a, e) local d = EffectData(); d:SetOrigin(p); util.Effect(n, d) end
function ParticleEffectAttach(n, t, e, att) if IsValid(e) then local d = EffectData(); d:SetOrigin(e:GetPos()); util.Effect(n, d) end end
function CreateParticleSystem() return setmetatable({}, { __index = function() return function() end end }) end
function game.AddParticles() end
function Derma_Message() end function Derma_Query() end function Derma_StringRequest() end function Derma_DrawBackgroundBlur() end
function Derma_Hook() end function Derma_Install_Convar_Functions() end
function RememberCursorPosition() end function RestoreCursorPosition() end
function AddOriginToPVS() end
function GetHUDPanel() return vgui.GetWorldPanel() end
function SuppressHostEvents() end
function EmitSound(s, p, ent, ch, vol, lvl, fl, tono) sound.Play(s, p, lvl, tono, vol) end
function EmitSentence() end
function PrintMessage(t, s) if t == HUD_PRINTCENTER or t == HUD_PRINTTALK then notification.AddLegacy(s, 0, 3) else Msg(s .. "\n") end end
function AddConsoleCommand() end
function IsInGame() return true end
function LocalToWorld2() end
function NumModelSkins() return 1 end
function GetPredictionPlayer() return LocalPlayer() end
function DisableClipping() return false end
function DrawBloom() end
function Add_NPC_Class(n) _G[n] = (_G.__npcClases or 30); _G.__npcClases = _G[n] + 1 end
function FixInvalidPhysicsObject() end

-- ---------- valores fijos de GMod ----------
vector_origin, vector_up, angle_zero = Vector(0, 0, 0), Vector(0, 0, 1), Angle(0, 0, 0)
color_white, color_black, color_transparent = Color(255, 255, 255, 255), Color(0, 0, 0, 255), Color(255, 255, 255, 0)
for _, n in ipairs({ "CMoveData", "CUserCmd", "ConVar", "IMaterial", "ITexture", "CEffectData", "CTakeDamageInfo", "CSoundPatch", "IMesh", "VMatrix", "NextBot", "CNavArea", "PathFollower", "CLuaLocomotion", "CRecipientFilter", "File", "CLuaParticle", "CLuaEmitter", "ProjectedTexture", "CNewParticleEffect", "SurfaceInfo", "bf_read", "IRestore", "ISave" }) do FindMetaTable(n) end

-- ---------- gmod, saverestore y la base de los efectos ----------
gmod = gmod or {}
function gmod.GetGamemode() return GAMEMODE end
saverestore = saverestore or {}
for _, n in ipairs({ "AddSaveHook", "AddRestoreHook", "WriteTable", "ReadTable", "WriteVar", "ReadVar", "PreSave", "PreRestore", "LoadEntity", "SaveEntity" }) do saverestore[n] = function() end end
__EFFECT_BASE = {}
-- (la de GMod, gamemodes/base/entities/effects/base.lua: desde la boca del arma de la vista, o del modelo del mundo)
function __EFFECT_BASE:GetTracerShootPos(Position, Ent, Attachment)
  self.ViewModelTracer = false
  if not IsValid(Ent) then return Position end
  if not Ent:IsWeapon() then return Position end
  if Ent:IsCarriedByLocalPlayer() and not LocalPlayer():ShouldDrawLocalPlayer() then
    local ViewModel = LocalPlayer():GetViewModel()
    if ViewModel:IsValid() then
      local att = ViewModel:GetAttachment(Attachment)
      if att then Position = att.Pos; self.ViewModelTracer = true end
    end
  else
    local att = Ent:GetAttachment(Attachment)
    if att then Position = att.Pos end
  end
  return Position
end
function __EFFECT_BASE:Render() end
function __EFFECT_BASE:Think() return false end

-- ---------- coroutine.wait de GMod ----------
function coroutine.wait(s) local t = CurTime() + (tonumber(s) or 0) while CurTime() < t do coroutine.yield() end end
-- ---------- NPC de una clase de un addon (menú de NPCs) ----------
-- (la tabla del fundido de pantalla, como GMod: el Cartoon Cat de DrGBase la usa al agarrarte —SCREENFADE.IN— y sin ella
-- su Lua se cortaba en el medio del agarre)
SCREENFADE = SCREENFADE or { IN = 1, OUT = 2, MODULATE = 4, STAYOUT = 8, PURGE = 16 }
function __gmCrearNPC(c, pos, m, yaw)
  local e = ents.Create(c) if not IsValid(e) then return end
  e:SetPos(pos)
  -- (mirando al jugador, como el menú de GMod —InternalSpawnNPC: el ángulo del jugador + 180—. Antes salían todos mirando
  -- al este: los nextbots que buscan con la vista —DrGBase, 150° de campo visual— no veían al jugador que los había puesto
  -- y se iban a pasear, quietos o lejos, y nunca atacaban)
  if yaw == nil then local pl = player.GetAll()[1] if IsValid(pl) then yaw = pl:GetAngles().y + 180 end end
  if yaw then e:SetAngles(Angle(0, yaw, 0)) end
  if m then e:SetModel(m) end
  e:Spawn() e:Activate() return e
end
-- ---------- list, language ----------
list = list or {}
do local L = {}
  function list.Get(n) L[n] = L[n] or {}; return table.Copy(L[n]) end
  function list.GetForEdit(n) L[n] = L[n] or {}; return L[n] end
  function list.GetTable() return table.GetKeys(L) end
  function list.Set(n, k, v) L[n] = L[n] or {}; L[n][k] = v; if __gmLista then __gmLista(n, k, v) end end
  function list.Add(n, v) L[n] = L[n] or {}; L[n][#L[n] + 1] = v end
  function list.Contains(n, k) return L[n] ~= nil and L[n][k] ~= nil end
  function list.HasEntry(n, k) return L[n] ~= nil and L[n][k] ~= nil end
end
language = language or {}
do local F = {}
  function language.Add(k, v) F[k] = v end
  function language.GetPhrase(k) if type(k) ~= "string" then return k end local s = string.gsub(k, "^#", ""); return F[s] or F[k] or (__jxFrase and __jxFrase(s)) or s end
end

-- ---------- vgui y derma: paneles que aceptan todo (la UI de GMod no se dibuja; lo que dibuja la HUD sí) ----------
vgui = vgui or {}
do
  local PM = {}
  local panelMeta = { MetaName = "Panel", __index = function(p, k)
    local v = rawget(PM, k); if v ~= nil then return v end
    local cls = rawget(p, "__clase"); if cls then v = cls[k]; if v ~= nil then return v end end
    if type(k) == "string" and (string.sub(k, 1, 3) == "Get" or string.sub(k, 1, 2) == "Is" or string.sub(k, 1, 3) == "Has") then
      return function() return 0, 0 end
    end
    return function(s) return s end
  end, __tostring = function(p) return "Panel: [" .. tostring(rawget(p, "__nombre")) .. "]" end }
  RegisterMetaTable("Panel", PM)
  PM.MetaName = "Panel"
  local registro = {}
  function PM:IsValid() return not rawget(self, "__quitado") end
  function PM:Remove() rawset(self, "__quitado", true) end
  function PM:GetSize() return rawget(self, "__w") or 64, rawget(self, "__h") or 24 end
  function PM:SetSize(w, h) rawset(self, "__w", w); rawset(self, "__h", h) end
  function PM:GetWide() return rawget(self, "__w") or 64 end
  function PM:GetTall() return rawget(self, "__h") or 24 end
  function PM:SetWide(w) rawset(self, "__w", w) end
  function PM:SetTall(h) rawset(self, "__h", h) end
  function PM:GetPos() return rawget(self, "__x") or 0, rawget(self, "__y") or 0 end
  function PM:SetPos(x, y) rawset(self, "__x", x); rawset(self, "__y", y) end
  function PM:GetParent() return rawget(self, "__padre") end
  function PM:GetChildren() return rawget(self, "__hijos") or {} end
  function PM:GetText() return rawget(self, "__texto") or "" end
  function PM:SetText(t) rawset(self, "__texto", t) end
  function PM:GetValue() return rawget(self, "__valor") or 0 end
  function PM:SetValue(v) rawset(self, "__valor", v) end
  function PM:IsVisible() return rawget(self, "__oculto") ~= true end
  function PM:SetVisible(v) rawset(self, "__oculto", not v) end
  function PM:GetName() return rawget(self, "__nombre") or "" end
  function PM:GetClassName() return rawget(self, "__nombre") or "Panel" end
  function PM:GetTable() return self end
  function PM:Add(c) return vgui.Create(c, self) end
  function PM:GetContentSize() return 64, 24 end
  function PM:ChildCount() return #(rawget(self, "__hijos") or {}) end
  function PM:GetChild(i) return (rawget(self, "__hijos") or {})[i + 1] end
  function PM:LocalToScreen(x, y) return x, y end
  function PM:ScreenToLocal(x, y) return x, y end
  function PM:CursorPos() return 0, 0 end
  function PM:GetAlpha() return 255 end
  function PM:GetDock() return NODOCK end
  local function nuevo(clase, padre, nombre)
    local p = setmetatable({ __nombre = nombre or clase, __padre = padre, __clase = registro[clase] }, panelMeta)
    if padre and type(padre) == "table" then local h = rawget(padre, "__hijos"); if not h then h = {}; rawset(padre, "__hijos", h) end h[#h + 1] = p end
    -- (como GMod: sólo el Init de la clase, que llama al de su base con self.BaseClass.Init si quiere)
    local c = registro[clase]
    local f = c and c.Init
    if f then local ok, e = pcall(f, p); if not ok then ErrorNoHalt("vgui " .. tostring(clase) .. ": " .. tostring(e)) end end
    return p
  end
  function vgui.Create(clase, padre, nombre) return nuevo(clase, padre, nombre) end
  function vgui.CreateFromTable(t, padre, nombre) local p = nuevo(nil, padre, nombre); rawset(p, "__clase", t); if t and t.Init then pcall(t.Init, p) end return p end
  -- (la base de todo: métodos que no hacen nada, así self.BaseClass.Init/Paint/Think de un panel derivado de Panel anda)
  local panelBase = setmetatable({}, { __index = function() return function() end end })
  function vgui.Register(n, t, base) t.__base = registro[base or "Panel"]; if t.__base then setmetatable(t, { __index = t.__base }) end rawset(t, "BaseClass", t.__base or panelBase); t.Base = base or "Panel"; registro[n] = t; t.ThisClass = n; baseclass.Set(n, t); return t end
  function vgui.RegisterTable(t, base) t.__base = registro[base or "Panel"]; if t.__base then setmetatable(t, { __index = t.__base }) end rawset(t, "BaseClass", t.__base or panelBase); t.Base = base or "Panel"; return t end
  function vgui.RegisterFile() end
  function vgui.GetControlTable(n) return registro[n] end
  function vgui.Exists(n) return registro[n] ~= nil end
  local mundo = setmetatable({ __nombre = "WorldPanel" }, panelMeta)
  function vgui.GetWorldPanel() return mundo end
  function vgui.GetHoveredPanel() return nil end
  function vgui.GetKeyboardFocus() return nil end
  function vgui.CursorVisible() return false end
  function vgui.IsHoveringWorld() return true end
  function vgui.FocusedHasParent() return false end
  for _, n in ipairs({ "Panel", "EditablePanel", "DPanel", "DFrame", "DButton", "DLabel", "DImage", "DImageButton", "DTextEntry", "DNumSlider", "DCheckBox", "DCheckBoxLabel", "DComboBox", "DListView", "DScrollPanel", "DPropertySheet", "DCollapsibleCategory", "DForm", "DGrid", "DIconLayout", "DModelPanel", "DColorMixer", "DHTML", "HTML", "DMenu", "DMenuBar", "DTree", "DListLayout", "DNumberWang", "DProgress", "DBinder", "DHorizontalScroller", "DVerticalDivider", "DHorizontalDivider", "DTileLayout", "DSprite", "DShape", "DPanelList", "DCategoryList", "DAdjustableModelPanel", "DColorButton", "DRGBPicker", "DColorCube", "DAlphaBar", "DExpandButton", "DSizeToContents", "DKillIcon", "DNotify", "DTooltip", "DDrawer", "DCategoryHeader", "SpawnIcon", "ContentIcon", "Label", "Button", "TextEntry", "RichText", "ImageCheckBox", "Slider", "DSlider", "DScrollBarGrip", "DVScrollBar", "DEntityProperties", "DProperties", "DFileBrowser", "DIconBrowser", "DLabelEditable", "DLabelURL", "DMenuOption", "DMenuOptionCVar", "DListBox", "DModelSelect", "DModelSelectMulti", "DPanelSelect", "DTab", "DCheckBoxLabel", "DGrid", "ControlPanel", "DNumPad", "DImageButton", "AvatarImage", "Material", "PropSelect", "CtrlNumPad", "DTextEntry" }) do
    if not registro[n] then registro[n] = { ThisClass = n } end
  end
  derma = derma or {}
  function derma.DefineControl(n, d, t, b) t.Derma = { ClassName = n, Description = d, BaseClass = b }; local r = vgui.Register(n, t, b); _G[n] = t; return r end
  function derma.GetDefaultSkin() return {} end
  function derma.GetNamedSkin() return {} end
  function derma.DefineSkin() end
  function derma.SkinHook() end
  function derma.Color(n, p, d) return d or Color(255, 255, 255) end
  function derma.RefreshSkins() end
  function derma.GetControlList() return {} end
  function derma.SkinChangeIndex() return 0 end
  derma.Controls = {}
  function DermaMenu() return vgui.Create("DMenu") end
end

-- ---------- bases de las clases: weapon_base, base_anim, base_gmodentity, base_ai, base_nextbot ----------
do
  local SWEP = { Base = nil, Folder = "weapons/weapon_base", ClassName = "weapon_base",
    PrintName = "Scripted Weapon", Author = "", Contact = "", Purpose = "", Instructions = "", Category = "Other",
    ViewModelFOV = 62, ViewModelFlip = false, ViewModel = "models/weapons/v_pistol.mdl", WorldModel = "models/weapons/w_357.mdl",
    Spawnable = false, AdminOnly = false, AdminSpawnable = false, Slot = 0, SlotPos = 10, DrawAmmo = true, DrawCrosshair = true, Weight = 5, AutoSwitchTo = true, AutoSwitchFrom = true, BounceWeaponIcon = true, DrawWeaponInfoBox = true, SwayScale = 1, BobScale = 1, UseHands = false, m_WeaponDeploySpeed = 1,
    Primary = { ClipSize = 8, DefaultClip = 32, Automatic = false, Ammo = "Pistol" },
    Secondary = { ClipSize = 8, DefaultClip = 32, Automatic = false, Ammo = "Pistol" } }
  function SWEP:Initialize() self:SetHoldType("pistol") end
  function SWEP:PrimaryAttack()
    if not self:CanPrimaryAttack() then return end
    self:EmitSound("Weapon_AR2.Single")
    self:ShootBullet(150, 1, 0.01, self.Primary.Ammo)
    self:TakePrimaryAmmo(1)
    if IsValid(self.Owner) and self.Owner.ViewPunch then self.Owner:ViewPunch(Angle(-1, 0, 0)) end
  end
  function SWEP:SecondaryAttack()
    if not self:CanSecondaryAttack() then return end
    self:EmitSound("Weapon_Shotgun.Single")
    self:ShootBullet(150, 9, 0.2, self.Secondary.Ammo)
    self:TakeSecondaryAmmo(1)
  end
  function SWEP:Reload() self:DefaultReload(ACT_VM_RELOAD) end
  function SWEP:Think() end
  function SWEP:Holster() return true end
  function SWEP:Deploy() return true end
  function SWEP:OnRemove() end
  function SWEP:OwnerChanged() end
  function SWEP:OnDrop() end
  function SWEP:Equip() end
  function SWEP:EquipAmmo() end
  function SWEP:ShouldDropOnDie() return true end
  function SWEP:ShootEffects()
    self:SendWeaponAnim(ACT_VM_PRIMARYATTACK)
    if IsValid(self.Owner) then self.Owner:MuzzleFlash(); self.Owner:SetAnimation(PLAYER_ATTACK1) end
  end
  function SWEP:ShootBullet(dano, n, cono, municion, fuerza, trazador)
    local o = self.Owner; if not IsValid(o) then return end
    local b = { Num = n or 1, Src = o:GetShootPos(), Dir = o:GetAimVector(), Spread = Vector(cono or 0, cono or 0, 0), Tracer = trazador or 5, Force = fuerza or 1, Damage = dano or 1, AmmoType = municion or self.Primary.Ammo }
    o:FireBullets(b)
    self:ShootEffects()
  end
  function SWEP:TakePrimaryAmmo(n)
    if self:Clip1() <= 0 then if self:Ammo1() <= 0 then return end self.Owner:RemoveAmmo(n, self:GetPrimaryAmmoType()) return end
    self:SetClip1(self:Clip1() - n)
  end
  function SWEP:TakeSecondaryAmmo(n)
    if self:Clip2() <= 0 then if self:Ammo2() <= 0 then return end self.Owner:RemoveAmmo(n, self:GetSecondaryAmmoType()) return end
    self:SetClip2(self:Clip2() - n)
  end
  function SWEP:CanPrimaryAttack()
    if self:Clip1() <= 0 and self.Primary.ClipSize > 0 then self:EmitSound("Weapon_Pistol.Empty"); self:SetNextPrimaryFire(CurTime() + 0.2); self:Reload(); return false end
    return true
  end
  function SWEP:CanSecondaryAttack()
    if self:Clip2() <= 0 and self.Secondary.ClipSize > 0 then self:EmitSound("Weapon_Pistol.Empty"); self:SetNextSecondaryFire(CurTime() + 0.2); return false end
    return true
  end
  function SWEP:Ammo1() return IsValid(self.Owner) and self.Owner:GetAmmoCount(self:GetPrimaryAmmoType()) or 0 end
  function SWEP:Ammo2() return IsValid(self.Owner) and self.Owner:GetAmmoCount(self:GetSecondaryAmmoType()) or 0 end
  function SWEP:DoImpactEffect() return false end
  function SWEP:FireAnimationEvent() end
  function SWEP:DrawHUD() end
  function SWEP:DrawHUDBackground() end
  function SWEP:DrawWeaponSelection() end
  function SWEP:PrintWeaponInfo() end
  function SWEP:DrawWorldModel() self:DrawModel() end
  function SWEP:DrawWorldModelTranslucent() self:DrawModel() end
  function SWEP:GetViewModelPosition(p, a) return p, a end
  function SWEP:CalcViewModelView(vm, op, oa, p, a) return p, a end
  function SWEP:TranslateFOV(f) return f end
  function SWEP:AdjustMouseSensitivity() return nil end
  function SWEP:CustomAmmoDisplay() end
  function SWEP:FreezeMovement() return false end
  function SWEP:ViewModelDrawn() end
  function SWEP:PreDrawViewModel() end
  function SWEP:PostDrawViewModel() end
  function SWEP:HUDShouldDraw() return true end
  function SWEP:ShouldDrawViewModel() return true end
  function SWEP:SetDeploySpeed(s) self.m_WeaponDeploySpeed = tonumber(s) end
  function SWEP:SetupDataTables() end
  function SWEP:TranslateActivity(a) return -1 end
  function SWEP:NPCShoot_Primary() self:PrimaryAttack() end
  function SWEP:NPCShoot_Secondary() self:SecondaryAttack() end
  function SWEP:GetCapabilities() return 0 end
  function SWEP:OnRestore() end
  function SWEP:OnReloaded() end
  function SWEP:AcceptInput() return false end
  function SWEP:KeyValue() end
  function SWEP:Precache() end
  function SWEP:CalcView(p, pos, ang, fov) return pos, ang, fov end
  weapons.Register(SWEP, "weapon_base")

  -- (la raíz tiene de base a sí misma, como en GMod: el Terminator sube por las Base con scripted_ents.GetStored hasta la
  -- que se nombra a sí misma; con Base = nil llegaba a GetStored(nil) y su Initialize fallaba)
  local ENT = { Type = "anim", Base = "base_entity", ClassName = "base_entity", PrintName = "", Author = "", Contact = "", Purpose = "", Instructions = "", Spawnable = false, AdminOnly = false, RenderGroup = RENDERGROUP_OPAQUE, AutomaticFrameAdvance = false }
  function ENT:Initialize() end
  function ENT:Think() end
  function ENT:OnRemove() end
  function ENT:Draw() self:DrawModel() end
  function ENT:DrawTranslucent() self:Draw() end
  function ENT:PhysicsCollide() end
  function ENT:PhysicsUpdate() end
  function ENT:Touch() end
  function ENT:StartTouch() end
  function ENT:EndTouch() end
  function ENT:Use() end
  function ENT:OnTakeDamage() end
  function ENT:SetupDataTables() end
  function ENT:KeyValue() end
  function ENT:AcceptInput() return false end
  function ENT:UpdateTransmitState() return TRANSMIT_PVS end
  function ENT:CanProperty() return true end
  function ENT:CanTool() return true end
  function ENT:SpawnFunction(ply, tr, clase)
    if not tr.Hit then return end
    local e = ents.Create(clase or self.ClassName)
    e:SetPos(tr.HitPos + tr.HitNormal * 16)
    e:Spawn(); e:Activate()
    return e
  end
  function ENT:OnRestore() end
  function ENT:OnReloaded() end
  function ENT:StoreOutput() end
  function ENT:TriggerOutput() end
  function ENT:PassesTriggerFilters() return true end
  function ENT:PhysicsSimulate() return SIM_NOTHING end
  function ENT:GravGunPunt() return true end
  function ENT:GravGunPickupAllowed() return true end
  function ENT:PhysgunPickup() return true end
  function ENT:ImpactTrace() end
  scripted_ents.Register(ENT, "base_entity")
  local A = table.Copy(ENT); A.ClassName = "base_anim"; A.Base = "base_entity"
  scripted_ents.Register(A, "base_anim")
  local G = table.Copy(ENT); G.ClassName = "base_gmodentity"; G.Base = "base_anim"
  function G:SetOverlayText(t) self:SetNWString("GModOverlayText", t) end
  function G:GetOverlayText() return self:GetNWString("GModOverlayText") end
  function G:SetPlayer(p) self.Founder = p end
  function G:GetPlayer() return self.Founder or NULL end
  scripted_ents.Register(G, "base_gmodentity")
  local P = table.Copy(ENT); P.ClassName = "base_point"; P.Type = "point"; P.Base = "base_entity"
  scripted_ents.Register(P, "base_point")
  local B = table.Copy(ENT); B.ClassName = "base_brush"; B.Type = "brush"; B.Base = "base_entity"
  scripted_ents.Register(B, "base_brush")
  local F = table.Copy(ENT); F.ClassName = "base_filter"; F.Type = "filter"; F.Base = "base_entity"
  scripted_ents.Register(F, "base_filter")
  local N = table.Copy(ENT); N.ClassName = "base_ai"; N.Type = "ai"; N.Base = "base_entity"; N.AutomaticFrameAdvance = true
  function N:SelectSchedule() end
  function N:StartSchedule() end
  function N:RunAI() end
  function N:TaskStart_FindEnemy() end
  function N:Task_FindEnemy() self:TaskComplete() end
  function N:TaskComplete() end
  function N:OnCondition() end
  function N:StartEngineTask() end
  function N:RunEngineTask() end
  scripted_ents.Register(N, "base_ai")
  local NB = table.Copy(ENT); NB.ClassName = "base_nextbot"; NB.Type = "nextbot"; NB.Base = "base_entity"
  function NB:RunBehaviour() end
  -- (como el base_nextbot de GMod: la corrutina de RunBehaviour, que cada cuadro sigue hasta su próximo yield)
  function NB:BehaveStart() self.BehaveThread = coroutine.create(function() self:RunBehaviour() end) end
  function NB:BehaveUpdate(fInterval)
    if not self.BehaveThread then return end
    if coroutine.status(self.BehaveThread) == "dead" then self.BehaveThread = nil return end
    local ok, message = coroutine.resume(self.BehaveThread)
    if ok == false then self.BehaveThread = nil ErrorNoHalt(tostring(self) .. " Error: " .. tostring(message) .. "\n") end
  end
  function NB:MoveToPos(pos, options)
    options = options or {}
    local path = Path("Follow")
    path:SetMinLookAheadDistance(options.lookahead or 300)
    path:SetGoalTolerance(options.tolerance or 20)
    path:Compute(self, pos)
    if not path:IsValid() then return "failed" end
    while path:IsValid() do
      path:Update(self)
      if self.loco:IsStuck() then self:HandleStuck() return "stuck" end
      if options.maxage and path:GetAge() > options.maxage then return "timeout" end
      if options.repath and path:GetAge() > options.repath then path:Compute(self, pos) end
      coroutine.yield()
    end
    return "ok"
  end
  function NB:PlaySequenceAndWait(name, speed)
    local len = self:SetSequence(name)
    speed = speed or 1
    self:ResetSequenceInfo() self:SetCycle(0) self:SetPlaybackRate(speed)
    coroutine.wait((len or 0) / speed)
  end
  function NB:HandleStuck() self.loco:ClearStuck() end
  -- (sin malla de navegación: un lugar al azar dentro del radio)
  function NB:FindSpot(type, options) options = options or {} local r = options.radius or 1000 return self:GetPos() + Vector(math.Rand(-r, r), math.Rand(-r, r), 0) end
  function NB:FindSpots(options) local t = {} for i = 1, 5 do t[i] = { vector = self:FindSpot("random", options), distance = 0 } end return t end
  -- (como el de GMod: caminando o corriendo, BodyMoveXY pone move_x/move_y y el paso según la velocidad)
  function NB:BodyUpdate()
    local act = self:GetActivity()
    if act == ACT_RUN or act == ACT_WALK then self:BodyMoveXY() return end
    self:FrameAdvance()
  end
  function NB:OnStuck() end
  function NB:OnUnStuck() end
  function NB:OnInjured() end
  function NB:OnKilled(dmg) hook.Run("OnNPCKilled", self, dmg:GetAttacker(), dmg:GetInflictor()); self:BecomeRagdoll(dmg) end
  function NB:OnOtherKilled() end
  function NB:OnContact() end
  function NB:OnLandOnGround() end
  function NB:OnLeaveGround() end
  function NB:OnNavAreaChanged() end
  scripted_ents.Register(NB, "base_nextbot")
  local V = table.Copy(ENT); V.ClassName = "base_vehicle"; V.Type = "vehicle"; V.Base = "base_entity"
  scripted_ents.Register(V, "base_vehicle")
end

-- ---------- la base de las armas de TTT (Trouble in Terrorist Town) ----------
-- Las armas hechas para TTT heredan de weapon_tttbase (y las granadas de weapon_tttbasegrenade), que vienen con ese modo
-- de juego. Acá van bases propias con lo que esas armas usan (tipos de arma, roles, mira de hierro, disparo con retroceso
-- y dispersión, granadas que se tiran y explotan): así andan en el sandbox.
WEAPON_NONE, WEAPON_MELEE, WEAPON_PISTOL, WEAPON_HEAVY, WEAPON_NADE, WEAPON_CARRY, WEAPON_EQUIP1, WEAPON_EQUIP2, WEAPON_ROLE = 0, 1, 2, 3, 4, 5, 6, 7, 8
WEAPON_EQUIP = WEAPON_EQUIP1; WEAPON_UNARMED = -1
ROLE_INNOCENT, ROLE_TRAITOR, ROLE_DETECTIVE = 0, 1, 2; ROLE_NONE = ROLE_INNOCENT
EQUIP_NONE, EQUIP_ARMOR, EQUIP_RADAR, EQUIP_DISGUISE = 0, 1, 2, 4
LANG = LANG or { AddToLanguage = function() end, GetTranslation = function(n) return n end, GetParamTranslation = function(n) return n end, TryTranslation = function(n) return n end, GetUnsafeLanguageTable = function() return {} end, GetRawTranslation = function(n) return n end }
GetTranslation = GetTranslation or function(n) return n end
GetPTranslation = GetPTranslation or function(n) return n end
-- (los números de verdad de PLAYER_*: el SetAnimation del jugador los distingue —PLAYER_ATTACK1 es el gesto de ataque—)
PLAYER_IDLE, PLAYER_WALK, PLAYER_JUMP, PLAYER_SUPERJUMP, PLAYER_DIE, PLAYER_ATTACK1, PLAYER_IN_VEHICLE, PLAYER_RELOAD, PLAYER_START_AIMING, PLAYER_LEAVE_AIMING = 0, 1, 2, 3, 4, 5, 6, 7, 8, 9
-- (el comando del jugador de este cuadro, CUserCmd: CW 2.0 siembra el azar de cada disparo con su CommandNumber y sin él
-- ninguna bala salía; y lo que ArcCW pregunta del jugador al disparar y al mover la vista)
do
  local P, C, E = FindMetaTable("Player"), FindMetaTable("CUserCmd"), FindMetaTable("Entity")
  if P and C then
    C.__index = C
    local n = 0
    function C:CommandNumber() return self.n end
    function C:TickCount() return self.n end
    function C:KeyDown(k) return LocalPlayer():KeyDown(k) end
    function C:GetButtons()
      local b = 0
      for _, k in ipairs({ IN_ATTACK, IN_JUMP, IN_DUCK, IN_FORWARD, IN_BACK, IN_USE, IN_MOVELEFT, IN_MOVERIGHT, IN_ATTACK2, IN_RELOAD, IN_SPEED, IN_WALK, IN_ZOOM }) do
        if isnumber(k) and LocalPlayer():KeyDown(k) then b = bit.bor(b, k) end
      end
      return b
    end
    function C:GetViewAngles() return LocalPlayer():EyeAngles() end
    for _, k in ipairs({ "GetForwardMove", "GetSideMove", "GetUpMove", "GetMouseX", "GetMouseY", "GetMouseWheel", "GetImpulse" }) do C[k] = function() return 0 end end
    for _, k in ipairs({ "SetButtons", "SetViewAngles", "SetForwardMove", "SetSideMove", "SetUpMove", "SetMouseX", "SetMouseY", "SetMouseWheel", "SetImpulse", "ClearButtons", "ClearMovement", "RemoveKey", "AddKey", "SelectWeapon" }) do C[k] = function() end end
    function C:IsForced() return false end
    P.GetCurrentCommand = P.GetCurrentCommand or function() n = n + 1 return setmetatable({ n = n }, C) end
    P.GetCurrentViewOffset = P.GetCurrentViewOffset or function(s) if s:Crouching() then return s:GetViewOffsetDucked() end return s:GetViewOffset() end
  end
  if E then E.GetAbsVelocity = E.GetAbsVelocity or function(s) return s:GetVelocity() end end
end
do
  local P = FindMetaTable and FindMetaTable("Player")
  if P then
    local function no() return false end
    P.IsTraitor = P.IsTraitor or no; P.IsDetective = P.IsDetective or no; P.IsActiveTraitor = P.IsActiveTraitor or no; P.IsActiveDetective = P.IsActiveDetective or no
    P.IsSpecial = P.IsSpecial or no; P.IsActiveSpecial = P.IsActiveSpecial or no; P.IsSpec = P.IsSpec or no
    P.IsTerror = P.IsTerror or function(s) return s:Alive() end; P.IsActive = P.IsActive or function(s) return s:Alive() end
    P.GetRole = P.GetRole or function() return ROLE_INNOCENT end; P.IsRole = P.IsRole or function(s, r) return r == ROLE_INNOCENT end
    P.GetCredits = P.GetCredits or function() return 0 end; P.SetCredits = P.SetCredits or function() end; P.SubtractCredits = P.SubtractCredits or function() end
    P.HasEquipmentItem = P.HasEquipmentItem or no; P.GetEquipmentItems = P.GetEquipmentItems or function() return EQUIP_NONE end
    P.CanCarryType = P.CanCarryType or function() return true end
  end
end
do
  local SWEP = { Base = "weapon_base", Folder = "weapons/weapon_tttbase", ClassName = "weapon_tttbase", PrintName = "TTT", Category = "TTT",
    Spawnable = false, Kind = WEAPON_NONE, AutoSpawnable = false, AllowDrop = true, IsSilent = false, NoSights = false, HeadshotMultiplier = 2.7, DeploySpeed = 1.4,
    Primary = { Sound = "Weapon_Pistol.Single", Recoil = 1.5, Damage = 1, NumShots = 1, Cone = 0.02, Delay = 0.15, ClipSize = -1, DefaultClip = -1, Automatic = false, Ammo = "none", ClipMax = -1 },
    Secondary = { ClipSize = 1, DefaultClip = 1, Automatic = false, Ammo = "none", ClipMax = -1 } }
  function SWEP:SetIronsights(b) self.__mira = b and true or false end
  function SWEP:GetIronsights() return self.__mira == true end
  function SWEP:Initialize() if self.HoldType then self:SetHoldType(self.HoldType) end self:SetIronsights(false); if self.SetDeploySpeed then self:SetDeploySpeed(self.DeploySpeed or 1.4) end end
  function SWEP:GetPrimaryCone() local c = self.Primary.Cone or 0.2; return self:GetIronsights() and c * 0.85 or c end
  function SWEP:GetHeadshotMultiplier() return self.HeadshotMultiplier or 2.7 end
  function SWEP:IsEquipment() return self.Kind == WEAPON_EQUIP1 or self.Kind == WEAPON_EQUIP2 end
  function SWEP:PrimaryAttack(worldsnd)
    self:SetNextSecondaryFire(CurTime() + 0.1)
    self:SetNextPrimaryFire(CurTime() + (self.Primary.Delay or 0.15))
    if not self:CanPrimaryAttack() then return end
    if self.Primary.Sound then self:EmitSound(self.Primary.Sound, self.Primary.SoundLevel) end
    self:ShootBullet(self.Primary.Damage, self.Primary.Recoil, self.Primary.NumShots, self:GetPrimaryCone())
    self:TakePrimaryAmmo(1)
    local o, r = self.Owner, self.Primary.Recoil or 1
    if IsValid(o) and o.ViewPunch then o:ViewPunch(Angle(math.Rand(-0.2, -0.1) * r, math.Rand(-0.1, 0.1) * r, 0)) end
  end
  function SWEP:DryFire(setnext)
    self:EmitSound("Weapon_Pistol.Empty")
    if setnext then setnext(self, CurTime() + 0.2) end
    self:Reload()
  end
  function SWEP:CanPrimaryAttack()
    if not IsValid(self.Owner) then return false end
    if self:Clip1() <= 0 and (self.Primary.ClipSize or 0) > 0 then self:DryFire(self.SetNextPrimaryFire); return false end
    return true
  end
  function SWEP:CanSecondaryAttack()
    if not IsValid(self.Owner) then return false end
    if self:Clip2() <= 0 and (self.Secondary.ClipSize or 0) > 0 then self:DryFire(self.SetNextSecondaryFire); return false end
    return true
  end
  function SWEP:ShootBullet(dmg, recoil, numbul, cone)
    self:SendWeaponAnim(self.PrimaryAnim or ACT_VM_PRIMARYATTACK)
    local o = self.Owner; if not IsValid(o) then return end
    if o.MuzzleFlash then o:MuzzleFlash() end; if o.SetAnimation then o:SetAnimation(PLAYER_ATTACK1) end
    cone = cone or 0.01
    o:FireBullets({ Num = numbul or 1, Src = o:GetShootPos(), Dir = o:GetAimVector(), Spread = Vector(cone, cone, 0), Tracer = 4, TracerName = self.Tracer or "Tracer", Force = 10, Damage = dmg or 1 })
  end
  function SWEP:SecondaryAttack()
    if self.NoSights or not self.IronSightsPos then return end
    self:SetIronsights(not self:GetIronsights())
    self:SetNextSecondaryFire(CurTime() + 0.3)
  end
  function SWEP:Reload()
    if (self.Primary.ClipSize or 0) <= 0 or self:Clip1() >= self.Primary.ClipSize or self:Ammo1() <= 0 then return end
    self:DefaultReload(self.ReloadAnim or ACT_VM_RELOAD)
    self:SetIronsights(false)
  end
  function SWEP:Deploy() self:SetIronsights(false); return true end
  function SWEP:Holster() self:SetIronsights(false); return true end
  function SWEP:PreDrop() end
  function SWEP:DampenDrop() end
  function SWEP:WasBought() end
  function SWEP:IsDropped() return not IsValid(self.Owner) end
  function SWEP:GetViewModelPosition(pos, ang)
    local o = self.IronSightsPos
    if not o or not self:GetIronsights() then return pos, ang end
    local a = self.IronSightsAng
    if a then ang = Angle(ang.p, ang.y, ang.r); ang:RotateAroundAxis(ang:Right(), a.x); ang:RotateAroundAxis(ang:Up(), a.y); ang:RotateAroundAxis(ang:Forward(), a.z) end
    return pos + ang:Right() * o.x + ang:Forward() * o.y + ang:Up() * o.z, ang
  end
  weapons.Register(SWEP, "weapon_tttbase")

  local G = { Base = "weapon_tttbase", Folder = "weapons/weapon_tttbasegrenade", ClassName = "weapon_tttbasegrenade", PrintName = "TTT", Category = "TTT", Kind = WEAPON_NADE, IsGrenade = true, NoSights = true, detonate_timer = 5,
    ViewModel = "models/weapons/v_grenade.mdl", WorldModel = "models/weapons/w_grenade.mdl", HoldType = "grenade",
    Primary = { ClipSize = -1, DefaultClip = -1, Automatic = false, Delay = 1.0, Ammo = "none" }, Secondary = { ClipSize = -1, DefaultClip = -1, Automatic = false, Ammo = "none" } }
  function G:GetGrenadeName() return "ttt_basegrenade_proj" end
  function G:PrimaryAttack()
    self:SetNextPrimaryFire(CurTime() + (self.Primary.Delay or 1))
    self:SendWeaponAnim(ACT_VM_THROW)
    if CLIENT then return end
    local o = self.Owner; if not IsValid(o) then return end
    local g = ents.Create(self:GetGrenadeName()); if not IsValid(g) then return end
    local ang = o:EyeAngles(); g:SetPos(o:GetShootPos() + ang:Forward() * 16 + ang:Right() * 6); g:SetAngles(ang); g:SetOwner(o)
    if g.SetThrower then g:SetThrower(o) end
    if g.SetDetonateExact then g:SetDetonateExact(CurTime() + (self.detonate_timer or 5)) end
    g:Spawn(); g:Activate()
    local p = g:GetPhysicsObject(); if IsValid(p) then p:SetVelocity(ang:Forward() * 700 + Vector(0, 0, 150)) end
  end
  function G:SecondaryAttack() end
  weapons.Register(G, "weapon_tttbasegrenade")

  local E = { Type = "anim", Base = "base_anim", ClassName = "ttt_basegrenade_proj", Model = "models/weapons/w_eq_flashbang_thrown.mdl" }
  function E:Initialize()
    self:SetModel(self.Model or "models/weapons/w_grenade.mdl")
    if SERVER then self:PhysicsInit(SOLID_VPHYSICS); self:SetMoveType(MOVETYPE_VPHYSICS); self:SetSolid(SOLID_VPHYSICS); local p = self:GetPhysicsObject(); if IsValid(p) then p:Wake() end end
    self.__det = self.__det or CurTime() + 3
  end
  function E:SetDetonateExact(t) self.__det = t end
  function E:GetDetonateExact() return self.__det end
  function E:SetDetonateTimer(t) self.__det = CurTime() + (t or 3) end
  function E:SetThrower(p) self.__thr = p end
  function E:GetThrower() return self.__thr end
  function E:Think()
    if SERVER and self.__det and CurTime() > self.__det then
      self.__det = nil
      local tr = util.TraceLine({ start = self:GetPos(), endpos = self:GetPos() + Vector(0, 0, -32), filter = self })
      self:Explode(tr)
    end
    self:NextThink(CurTime() + 0.05); return true
  end
  function E:Explode(tr)
    local e = EffectData(); e:SetOrigin(self:GetPos()); util.Effect("Explosion", e, true, true)
    util.BlastDamage(self, IsValid(self:GetThrower()) and self:GetThrower() or self, self:GetPos(), 200, 50)
    self:Remove()
  end
  scripted_ents.Register(E, "ttt_basegrenade_proj")
end

-- ---------- el gamemode (sandbox): GM y GAMEMODE ----------
GM = GM or { Name = "Sandbox", FolderName = "sandbox", Author = "", IsSandboxDerived = true }
GAMEMODE = GM
function GM:Initialize() end
function GM:InitPostEntity() end
function GM:Think() end
function GM:Tick() end
function GM:HUDPaint() end
function GM:HUDShouldDraw() return true end
function GM:PlayerSpawn() end
function GM:PlayerLoadout() end
function GM:PlayerDeath() end
function GM:PlayerSay(p, t) return t end
function GM:EntityTakeDamage() end
function GM:ScalePlayerDamage() end
function GM:ScaleNPCDamage() end
function GM:PlayerShouldTakeDamage() return true end
function GM:CalcView(p, o, a, f) return { origin = o, angles = a, fov = f } end
function GM:ShouldDrawLocalPlayer() return false end
function GM:KeyPress() end
function GM:KeyRelease() end
function GM:OnEntityCreated() end
function GM:EntityRemoved() end
function GM:PlayerSpawnedProp() end
function GM:PlayerSpawnedSENT() end
function GM:PlayerSpawnedSWEP() end
function GM:PlayerGiveSWEP() return true end
function GM:PlayerSpawnSENT() return true end
function GM:PlayerSpawnProp() return true end
function GM:PlayerNoClip() return true end
function GM:PhysgunPickup() return true end
function GM:GravGunPickupAllowed() return true end
function GM:CanTool() return true end
function GM:OnNPCKilled() end
function GM:AddNotify(t, ty, d) notification.AddLegacy(t, ty, d) end
function GM:GetGameDescription() return "Sandbox" end
function GM:PostDrawOpaqueRenderables() end
function GM:PostDrawTranslucentRenderables() end
function GM:PreDrawHUD() end
function GM:PostDrawHUD() end
function GM:RenderScreenspaceEffects() end
function GM:CreateMove() end
function GM:StartCommand() end
function GM:SetupMove() end
function GM:Move() end
function GM:FinishMove() end
function GM:PlayerFootstep() end
function GM:PlayerBindPress() end
function GM:SpawnMenuOpen() return true end
function GM:ContextMenuOpen() return true end
function GM:OnSpawnMenuOpen() end
function GM:OnSpawnMenuClose() end
function GM:PopulateToolMenu() end
function GM:AddToolMenuTabs() end
function GM:AddToolMenuCategories() end
function GM:PostReloadToolsMenu() end
function GM:PlayerInitialSpawn() end
function GM:PlayerDisconnected() end
function GM:PlayerCanPickupWeapon() return true end
function GM:PlayerSwitchWeapon() return false end
function GM:ShouldCollide() return true end
function GM:PlayerUse() return true end
function GM:CanPlayerSuicide() return true end
function GM:PlayerHurt() end
function GM:DoPlayerDeath() end
function GM:PlayerDeathThink() end
function GM:GetFallDamage() return 10 end
function GM:OnPlayerHitGround() end
function GM:PlayerCanHearPlayersVoice() return true, false end
function GM:PlayerStartVoice() end
function GM:PlayerEndVoice() end
function GM:ChatText() end
function GM:OnPlayerChat() end
function GM:PreDrawViewModel() end
function GM:PostDrawViewModel() end
function GM:CalcViewModelView(w, vm, op, oa, p, a) return p, a end
function GM:AdjustMouseSensitivity() return -1 end
function GM:HUDDrawTargetID() end
function GM:HUDAmmoPickedUp() end
function GM:HUDItemPickedUp() end
function GM:HUDWeaponPickedUp() end
function GM:DrawDeathNotice() end
function GM:AddDeathNotice() end
function GM:PlayerTraceAttack() return false end
function GM:EntityKeyValue() end
function GM:EntityFireBullets() end
function GM:PlayerButtonDown() end
function GM:PlayerButtonUp() end
function GM:Restored() end
function GM:Saved() end
function GM:ShutDown() end
function GM:VehicleMove() end
function GM:UpdateAnimation() end
function GM:CalcMainActivity() return ACT_HL2MP_IDLE, -1 end
function GM:TranslateActivity(p, a) return a end
function GM:DoAnimationEvent() return ACT_INVALID end
function GM:GrabEarAnimation() end
function GM:MouthMoveAnimation() end
function GM:HandlePlayerJumping() return false end
function GM:CreateTeams() end
function GM:PreGamemodeLoaded() end
function GM:OnGamemodeLoaded() end
function GM:PostGamemodeLoaded() end
function GM:NetworkEntityCreated() end
function GM:OnContextMenuOpen() end
function GM:OnContextMenuClose() end
function GM:GUIMousePressed() end
function GM:GUIMouseReleased() end
function GM:PreventScreenClicks() return false end
function GM:ScoreboardShow() end
function GM:ScoreboardHide() end
function GM:SetupWorldFog() return false end
function GM:SetupSkyboxFog() return false end
function GM:PostProcessPermitted() return true end
function GM:PlayerTick() end
function GM:PlayerPostThink() end
function GM:SetupPlayerVisibility() end
function GM:OnViewModelChanged() end
function GM:PlayerSelectSpawn() return NULL end
function GM:IsSpawnpointSuitable() return true end
function GM:PlayerSetModel() end
function GM:PlayerSetHandsModel() end
function GM:PlayerSpawnObject() return true end
function GM:PlayerSpawnRagdoll() return true end
function GM:PlayerSpawnNPC() return true end
function GM:PlayerSpawnVehicle() return true end
function GM:PlayerSpawnEffect() return true end
function GM:PlayerSpawnSWEP() return true end
function GM:PlayerSpawnedNPC() end
function GM:PlayerSpawnedRagdoll() end
function GM:PlayerSpawnedVehicle() end
function GM:PlayerSpawnedEffect() end
function GM:PlayerAuthed() end
function GM:NetworkIDValidated() return true end
function GM:PlayerConnect() end
function GM:PlayerShouldTaunt() return true end
function GM:PlayerStartTaunt() end
function GM:AllowPlayerPickup() return true end
function GM:PlayerCanPickupItem() return true end
function GM:PlayerDroppedWeapon() end
function GM:WeaponEquip() end
function GM:PlayerAmmoChanged() end
function GM:OnDamagedByExplosion() end
function GM:CanEditVariable() return true end
function GM:CanProperty() return true end
function GM:CanDrive() return true end
function GM:CanPlayerEnterVehicle() return true end
function GM:CanExitVehicle() return true end
function GM:PlayerEnteredVehicle() end
function GM:PlayerLeaveVehicle() end
function GM:GravGunPunt() return true end
function GM:GravGunOnPickedUp() end
function GM:GravGunOnDropped() end
function GM:OnPhysgunFreeze() return true end
function GM:OnPhysgunReload() return true end
function GM:PhysgunDrop() end
function GM:OnPhysgunPickup() end
function GM:PlayerFrozeObject() end
function GM:PlayerUnfrozeObject() end
function GM:OnPlayerPhysicsPickup() end
function GM:OnPlayerPhysicsDrop() end
function GM:FindUseEntity(p, e) return e end
function GM:PlayerCanJoinTeam() return true end
function GM:PlayerRequestTeam() end
function GM:PlayerJoinTeam() end
function GM:OnPlayerChangedTeam() end
function GM:ShowHelp() end
function GM:ShowTeam() end
function GM:ShowSpare1() end
function GM:ShowSpare2() end
function GM:PlayerSilentDeath() end
function GM:PlayerDeathSound() return false end
function GM:CreateEntityRagdoll() end
function GM:EntityNetworkedVarChanged() end
function GM:EntityEmitSound() end
function GM:PlayerStepSoundTime() return 350 end
function GM:CanUndo() return true end
function GM:PreUndo() end
function GM:PostUndo() end
function GM:PostCleanupMap() end
function GM:PreCleanupMap() end
function GM:VariableEdited() end
function GM:LoadGModSave() end
function GM:PlayerFrozeObject() end
function GM:PlayerSpray() return false end
function GM:PlayerSwitchFlashlight() return true end
function GM:PlayerCanSeePlayersChat() return true end
function GM:PlayerShouldTakeDamage() return true end
function GM:OnReloaded() end
function GM:HUDPaintBackground() end
function GM:AddHint() end
-- (del sandbox: el efecto de aparecer de un prop puesto con el menú o una herramienta)
function DoPropSpawnedEffect(e) end
function GM:SuppressHint() end
function GM:HUDDrawScoreBoard() end
function GM:HUDDrawPickupHistory() end
function GM:DrawOverlay() end
function GM:DrawMonitors() end
function GM:PreDrawEffects() end
function GM:PostDrawEffects() end
function GM:PreDrawOpaqueRenderables() end
function GM:PreDrawTranslucentRenderables() end
function GM:PreDrawSkyBox() end
function GM:PostDrawSkyBox() end
function GM:PreDrawHalos() end
function GM:PostDraw2DSkyBox() end
function GM:PreDrawPlayerHands() end
function GM:PostDrawPlayerHands() end
function GM:PrePlayerDraw() end
function GM:PostPlayerDraw() end
function GM:ShouldDrawLocalPlayer() return false end
function GM:InputMouseApply() return false end
function GM:CalcVehicleView(v, p, view) return view end
function GM:PlayerClassChanged() end
function GM:FinishChat() end
function GM:StartChat() return false end
function GM:ChatTextChanged() end
function GM:OnChatTab(t) return t end
function GM:OnUndo() end
function GM:OnCleanup() end
function GM:NotifyShouldTransmit() end
function GM:OnPermissionsChanged() end
function GM:PlayerFireAnimationEvent() end
function GM:SetPlayerSpeed() end
function GM:SpawniconGenerated() end
function GM:OnCrazyPhysics() end
function GM:PlayerSpawnAsSpectator() end
function GM:CanPlayerUnfreeze() return true end
function GM:PlayerCheckLimit() return true end
function GM:IsValid() return true end

-- ---------- lo que faltaba y usan addons reales (api_falta.mjs) ----------
table.FullCopy = table.FullCopy or table.Copy
function util.StringToType(s, t)
  t = string.lower(t or "")
  if t == "number" or t == "float" or t == "int" then return tonumber(s) end
  if t == "bool" or t == "boolean" then return tobool(s) end
  if t == "vector" then return Vector(s) end
  if t == "angle" then return Angle(s) end
  if t == "entity" then return Entity(tonumber(s) or 0) end
  return s
end
function Label(texto, padre) local l = vgui.Create("DLabel", padre) if l then l:SetText(texto or "") end return l end
function TauntCamera()
  return { ShouldDrawLocalPlayer = function() return false end, CalcView = function() return false end, CreateMove = function() return false end }
end

-- ---------- clases de jugador (player_manager de GMod): RegisterClass, SetPlayerClass, RunClass, OnPlayerSpawn ----------
-- (la clase base player_default no cambia el modelo: el jugador sigue con su personaje si el modo no pone otro)
do
  local Tipos, actual, inst = {}, setmetatable({}, { __mode = "k" }), setmetatable({}, { __mode = "k" })
  local PD = { DisplayName = "Default Class", SlowWalkSpeed = 100, WalkSpeed = 200, RunSpeed = 400, CrouchedWalkSpeed = 0.3, DuckSpeed = 0.3, UnDuckSpeed = 0.3,
    JumpPower = 200, CanUseFlashlight = true, MaxHealth = 100, MaxArmor = 100, StartHealth = 100, StartArmor = 0, DropWeaponOnDie = false, TeammateNoCollide = true, AvoidPlayers = true, UseVMHands = true }
  function PD:SetupDataTables() end
  function PD:Init() end
  function PD:Spawn() end
  function PD:Loadout() self.Player:RemoveAllAmmo(); self.Player:GiveAmmo(256, "Pistol", true); self.Player:Give("weapon_pistol") end
  function PD:SetModel() end
  function PD:Death() end
  function PD:CalcView(view) end
  function PD:CreateMove() end
  function PD:ShouldDrawLocal() end
  function PD:StartMove() end
  function PD:Move() end
  function PD:FinishMove() end
  function PD:ViewModelChanged() end
  function PD:PreDrawViewModel() end
  function PD:PostDrawViewModel() end
  function PD:GetHandsModel() return player_manager.TranslatePlayerHands("") end
  Tipos.player_default = PD
  baseclass.Set("player_default", PD)
  player_manager = player_manager or {}
  function player_manager.RegisterClass(name, t, base)
    Tipos[name] = t
    local b = base and Tipos[base] or (name ~= "player_default" and PD or nil)
    if b and b ~= t then setmetatable(t, { __index = b }); if t.BaseClass == nil then t.BaseClass = b end end
    baseclass.Set(name, t)
  end
  local function instancia(ply)
    local n = actual[ply]; if not n or not Tipos[n] then return nil end
    local i = inst[ply]; if i and i.__n == n then return i end
    i = setmetatable({ Player = ply, __n = n }, { __index = Tipos[n] }); inst[ply] = i; return i
  end
  function player_manager.SetPlayerClass(ply, n)
    if not Tipos[n] then ErrorNoHalt("SetPlayerClass - attempt to use unknown player class " .. tostring(n) .. "!\n") return end
    actual[ply] = n; inst[ply] = nil
    local c = instancia(ply)   -- (como ClassChanged de GMod: la tabla de datos y el Init de la clase)
    if c then c:SetupDataTables(); c:Init() end
  end
  function player_manager.GetPlayerClass(ply) return actual[ply] or "" end
  function player_manager.GetPlayerClasses() return Tipos end
  function player_manager.GetPlayerClassTable(ply) return instancia(ply) end
  function player_manager.ClearPlayerClass(ply) actual[ply] = nil; inst[ply] = nil end
  function player_manager.RunClass(ply, f, ...)
    local c = instancia(ply); if not c then return end
    local fn = c[f]; if type(fn) ~= "function" then return end
    return fn(c, ...)
  end
  function player_manager.OnPlayerSpawn(ply, transicion)
    local c = instancia(ply); if not c then return end
    ply:SetSlowWalkSpeed(c.SlowWalkSpeed); ply:SetWalkSpeed(c.WalkSpeed); ply:SetRunSpeed(c.RunSpeed); ply:SetCrouchedWalkSpeed(c.CrouchedWalkSpeed)
    ply:SetJumpPower(c.JumpPower); ply:SetMaxHealth(c.MaxHealth); ply:SetMaxArmor(c.MaxArmor)
    if not transicion then ply:SetHealth(c.StartHealth); ply:SetArmor(c.StartArmor) end
  end
end

-- ---------- herramientas de la Tool Gun de los addons (stools): el objeto de herramienta de GMod ----------
-- (cada herramienta es su tabla TOOL con estos métodos: sus ConVars "<modo>_x", los objetos que se van clickeando
-- para las de dos clics como cuerdas y soldaduras, las etapas y el dueño)
__ToolObj = {}
do
  local T = __ToolObj
  function T:GetOwner() return self.Owner or LocalPlayer() end
  function T:GetSWEP() return self.SWEP or self:GetOwner():GetActiveWeapon() end
  T.GetWeapon = T.GetSWEP
  function T:GetMode() return self.Mode end
  function T:GetClientInfo(n) return GetConVarString(self.Mode .. "_" .. n) end
  function T:GetClientNumber(n, d) local v = tonumber(GetConVarString(self.Mode .. "_" .. n)); if v == nil then return d or 0 end return v end
  function T:GetClientBool(n, d) local v = GetConVarString(self.Mode .. "_" .. n); if v == "" then return d or false end return v ~= "0" end
  function T:GetServerInfo(n) return GetConVarString(self.Mode .. "_" .. n) end
  -- (los presets del panel: "<modo>_x" → su valor por defecto; la Lightsaber lo llama al cargar, del lado del cliente)
  function T:BuildConVarList() local m, l = self:GetMode(), {} for k, v in pairs(self.ClientConVar or {}) do l[m .. "_" .. k] = v end return l end
  function T:CreateConVars() end
  function T:Allowed() return true end
  function T:Init() end
  function T:CheckObjects() for k, v in pairs(self.Objects) do if not (v.Ent and (v.Ent.IsWorld and v.Ent:IsWorld())) and not IsValid(v.Ent) then self:ClearObjects() return end end end
  function T:ClearObjects() self.Objects = {}; self.Stage = 0 end
  function T:NumObjects() local n = 0 for _ in pairs(self.Objects) do n = n + 1 end return n end
  function T:SetObject(i, ent, pos, phys, bone, norm)
    local lp = pos
    if IsValid(ent) and ent.WorldToLocal and not (ent.IsWorld and ent:IsWorld()) then lp = ent:WorldToLocal(pos) end
    self.Objects[i] = { Ent = ent, Pos = pos, Phys = phys, Bone = bone or 0, Normal = norm, LocalPos = lp }
  end
  function T:GetEnt(i) local o = self.Objects[i]; return o and o.Ent or NULL end
  function T:GetPos(i) local o = self.Objects[i]; if not o then return Vector() end if IsValid(o.Ent) and o.Ent.LocalToWorld and not (o.Ent.IsWorld and o.Ent:IsWorld()) then return o.Ent:LocalToWorld(o.LocalPos) end return o.Pos end
  function T:GetLocalPos(i) local o = self.Objects[i]; return o and o.LocalPos or Vector() end
  function T:GetBone(i) local o = self.Objects[i]; return o and o.Bone or 0 end
  function T:GetNormal(i) local o = self.Objects[i]; return o and o.Normal or Vector(0, 0, 1) end
  function T:GetPhys(i) local o = self.Objects[i]; if not o then return nil end if IsValid(o.Phys) then return o.Phys end if IsValid(o.Ent) and o.Ent.GetPhysicsObject then return o.Ent:GetPhysicsObject() end end
  function T:GetStage() return self.Stage or 0 end
  function T:SetStage(s) self.Stage = s end
  function T:GetOperation() return self.Operation or 0 end
  function T:SetOperation(o) self.Operation = o end
  function T:MakeGhostEntity() end
  function T:StartGhostEntity() end
  function T:UpdateGhostEntity() end
  function T:ReleaseGhostEntity() end
  function T:GetHelpText() return "" end
  function T:Think() end
  function T:Deploy() end
  function T:Holster() end
end
function __RB_ToolNuevo(t, modo)
  local o = setmetatable({ Mode = modo, Objects = {}, Stage = 0, Operation = 0, Owner = LocalPlayer() }, { __index = function(_, k) local v = t[k]; if v ~= nil then return v end return __ToolObj[k] end })
  if t.Init then pcall(t.Init, o) end
  return o
end

-- ---------- la base de los modos de juego (gamemodes/base de GMod): de acá derivan los que no son sandbox ----------
-- (lo del sandbox más lo que hace la base de verdad: aparecer con PlayerLoadout, morir y reaparecer, cambiar de equipo)
__GM_BASE = {}
for k, v in pairs(GM) do __GM_BASE[k] = v end
do
  local B = __GM_BASE
  B.Name = "Base"; B.FolderName = "base"; B.IsSandboxDerived = false; B.TeamBased = false; B.SecondsBetweenTeamSwitches = 10
  function B:PlayerSpawn(pl)
    if GAMEMODE.TeamBased and (pl:Team() == TEAM_SPECTATOR or pl:Team() == TEAM_UNASSIGNED) then GAMEMODE:PlayerSpawnAsSpectator(pl) return end
    pl:UnSpectate()
    player_manager.OnPlayerSpawn(pl)
    player_manager.RunClass(pl, "Spawn")
    hook.Call("PlayerLoadout", GAMEMODE, pl)
    hook.Call("PlayerSetModel", GAMEMODE, pl)
  end
  function B:PlayerSpawnAsSpectator(pl)
    pl:StripWeapons()
    if pl:Team() == TEAM_UNASSIGNED then pl:Spectate(OBS_MODE_FIXED) return end
    pl:SetTeam(TEAM_SPECTATOR); pl:Spectate(OBS_MODE_ROAMING)
  end
  function B:PlayerLoadout(pl) player_manager.RunClass(pl, "Loadout") end
  function B:PlayerSetModel(pl) player_manager.RunClass(pl, "SetModel") end
  function B:PlayerInitialSpawn(pl) pl:SetTeam(TEAM_UNASSIGNED) end
  function B:DoPlayerDeath(pl, att, dmg) pl:AddDeaths(1) if IsValid(att) and att:IsPlayer() then if att == pl then att:AddFrags(-1) else att:AddFrags(1) end end end
  function B:PlayerDeath(pl, inf, att) pl.NextSpawnTime = CurTime() + 2; pl.DeathTime = CurTime(); player_manager.RunClass(pl, "Death", inf, att) end
  function B:PlayerSilentDeath(pl) pl.NextSpawnTime = CurTime() + 2; pl.DeathTime = CurTime() end
  function B:PlayerDeathThink(pl)
    if pl.NextSpawnTime and pl.NextSpawnTime > CurTime() then return end
    if pl:IsBot() or pl:KeyPressed(IN_ATTACK) or pl:KeyPressed(IN_ATTACK2) or pl:KeyPressed(IN_JUMP) then pl:Spawn() end
  end
  function B:PlayerRequestTeam(ply, id)
    if not GAMEMODE.TeamBased then return end
    if not team.Joinable(id) then ply:ChatPrint("You can't join that team") return end
    if not GAMEMODE:PlayerCanJoinTeam(ply, id) then return end
    GAMEMODE:PlayerJoinTeam(ply, id)
  end
  function B:PlayerCanJoinTeam(ply, id)
    local t = GAMEMODE.SecondsBetweenTeamSwitches or 10
    if ply.LastTeamSwitch and RealTime() - ply.LastTeamSwitch < t then
      ply:ChatPrint(Format("Please wait %i more seconds before trying to change team again", (t - (RealTime() - ply.LastTeamSwitch)) + 1)) return false
    end
    if ply:Team() == id then ply:ChatPrint("You're already on that team") return false end
    return true
  end
  function B:PlayerJoinTeam(ply, id)
    local old = ply:Team()
    if ply:Alive() then if old == TEAM_SPECTATOR or old == TEAM_UNASSIGNED then ply:KillSilent() else ply:Kill() end end
    ply:SetTeam(id); ply.LastTeamSwitch = RealTime()
    GAMEMODE:OnPlayerChangedTeam(ply, old, id)
  end
  function B:OnPlayerChangedTeam(ply, old, new)
    if new == TEAM_SPECTATOR then local p = ply:EyePos(); ply:Spawn(); ply:SetPos(p)
    elseif old == TEAM_SPECTATOR or old == TEAM_UNASSIGNED then ply:Spawn() end
    PrintMessage(HUD_PRINTTALK, Format("%s joined '%s'", ply:Nick(), team.GetName(new)))
  end
  function B:CreateTeams() end
  function B:ShowTeam() end
  function B:ShowHelp() end
  function B:ShowSpare1() end
  function B:ShowSpare2() end
  function B:GetGameDescription() return GAMEMODE.Name end
  function B:CanPlayerSuicide() return true end
  function B:PlayerNoClip() return false end
  function B:HUDDrawTargetID() end
  function B:HUDDrawScoreBoard() end
  function B:ScoreboardShow() end
  function B:ScoreboardHide() end
  function B:PlayerConnect() end
  function B:PlayerAuthed() end
  function B:PlayerSelectSpawn(pl) return nil end
  function B:PlayerSelectTeamSpawn(id, pl) return nil end
  function B:IsSpawnpointSuitable() return true end
  function B:OnReloaded() end
  function B:ShutDown() end
end

-- ---------- herramientas (lua/weapons/gmod_tool/stools): se guardan para la Tool Gun ----------
TOOL = nil

-- ---------- la API de la wiki que faltaba (lo que usan los addons populares de la Workshop: api/sonda.lua) ----------
for _, n in ipairs({ "cvars", "concommand", "weapons", "scripted_ents", "list", "team", "player_manager", "util", "net", "utf8", "debug", "jit", "math", "string", "table", "gui", "vgui", "language" }) do _G[n] = _G[n] or {} end
do
  local function nada() end
  -- (las del menú principal de GMod —servidores, fondos, presets de addons, la pantalla de carga—: en una partida no
  -- hacen nada; están para que un addon que las toque no se corte)
  for _, k in ipairs({ "AddBackgroundImage", "CancelLoading", "ChangeBackground", "ClearBackgroundImages", "ClearLuaErrorGroup", "ClearProblem",
    "CreateNewAddonPreset", "DeleteAddonPreset", "DoStopServers", "FireAddonConflicts", "FireProblem", "FireProblemFromEngine", "GameDetails",
    "JoinServer", "LanguageChanged", "LoadAddonPresets", "LoadLastMap", "LoadNewsList", "OpenFolder", "OpenProblemsPanel", "RecordDemoFrame",
    "RefreshAddonConflicts", "RequestConnectToServer", "RequestPermission", "RunGameUICommand", "SaveAddonPresets", "SaveHideNews", "SaveLastMap",
    "ToggleFavourite", "UpdateAddonDisabledState", "UpdateAddonMapList", "UpdateGames", "UpdateLanguages", "UpdateLoadPanel", "UpdateMapList",
    "UpdateServerSettings", "UpdateSubscribedAddons", "AddPropsOfParent", "DTVar_ReceiveProxyGL", "OnModelLoaded", "TextEntryLoseFocus",
    "ChangeTooltip", "EndTooltip", "RemoveTooltip", "CreateContextMenu", "DrawBackground", "VisualizeLayout", "VGUIRect", "PrecacheScene",
    "PrecacheSentenceFile", "PrecacheSentenceGroup", "SetPhysConstraintSystem", "SavePresets", "MenuGetAddonData", "GetDemoFileDetails",
    "GetSaveFileDetails", "GetServers", "ListAddonPresets", "GetAPIManifest" }) do
    if _G[k] == nil then _G[k] = nada end
  end
  for k, v in pairs({ CanAddServerToFavorites = false, IsInLoading = false, IsServerBlacklisted = false, IsConCommandBlocked = false, NumDownloadables = 0,
    SentenceDuration = 0, GetDefaultLoadingHTML = "", GetAddonStatus = false, GetTimeoutInfo = false }) do
    if _G[k] == nil then _G[k] = function() return v end end
  end
  for _, k in ipairs({ "GetDownloadables", "GetMapList", "GetPlayerList", "LoadPresets", "BuildNetworkedVarsTable" }) do if _G[k] == nil then _G[k] = function() return {} end end end
  BRANCH = BRANCH or "unknown"
  JS_Language = JS_Language or nada; JS_Utility = JS_Utility or nada; JS_Workshop = JS_Workshop or nada
  function TranslateDownloadableName(s) return s end
  function GetLoadPanel() return nil end
  function GetLoadStatus() return "" end
  function GetOverlayPanel() return vgui.GetWorldPanel and vgui.GetWorldPanel() or nil end
  function FindTooltip() return nil end
  function RequestOpenURL(u) if gui and gui.OpenURL then gui.OpenURL(u) end end
  GMOD_OpenURLNoOverlay = RequestOpenURL

  -- (globales que usan los addons)
  function Player(id) for _, p in ipairs(player.GetAll()) do if p:UserID() == id then return p end end return NULL end
  function MsgAll(...) local t = { ... } for i = 1, #t do t[i] = tostring(t[i]) end print(table.concat(t)) end
  function ServerLog(s) print(s) end
  function SQLStr(s, sin) s = string.gsub(tostring(s), "'", "''"); s = string.gsub(s, "%z", ""); if sin then return s end return "'" .. s .. "'" end
  function DropEntityIfHeld(e) if IsValid(e) and e.ForcePlayerDrop then e:ForcePlayerDrop() end end
  function AddonMaterial(n) return Material(n) end
  function DynamicMaterial(n, sh) return CreateMaterial and CreateMaterial(n, sh or "UnlitGeneric", {}) or Material(n) end
  function MainEyePos() return EyePos() end
  function MainEyeAngles() return EyeAngles() end
  function gcinfo() return collectgarbage("count") end
  function newproxy(conmeta) local u = {} if conmeta then setmetatable(u, {}) end return u end
  function Localize(k, def) local v = language and language.GetPhrase and language.GetPhrase(k) if v == nil or v == k then return def or k end return v end
  function GetGlobalVar(k, d) if GetGlobal2Var then return GetGlobal2Var(k, d) end return d end
  function CreateSprite(m) local p = vgui.Create("DImage") if p and p.SetMaterial then p:SetMaterial(m) end return p end
  function PositionSpawnIcon(mdl, pos) return { origin = (pos or vector_origin) + Vector(-100, -100, 60), angles = Angle(25, 45, 0), fov = 20 } end
  -- (los menús Derma abiertos: CloseDermaMenus los cierra a todos)
  local menus = {}
  function RegisterDermaMenuForClose(m) menus[#menus + 1] = m end
  function CloseDermaMenus() for _, m in ipairs(menus) do if IsValid(m) then if m.Hide then m:Hide() elseif m.Remove then m:Remove() end end end menus = {} end
  -- (Derma_Anim: una animación de un panel con su función, de 0 a 1 en el tiempo pedido)
  function Derma_Anim(nombre, panel, f)
    local a = { Name = nombre, Panel = panel, Func = f, Running = false }
    function a:Start(largo, datos) self.StartTime = SysTime(); self.EndTime = SysTime() + (largo or 1); self.Length = largo or 1; self.Data = datos; self.Running = true end
    function a:Stop() self.Running = false end
    function a:Active() return self.Running end
    function a:Run()
      if not self.Running then return end
      local t = (SysTime() - self.StartTime) / self.Length; local fin = t >= 1
      if fin then t = 1; self.Running = false end
      if self.Func then self.Func(self.Panel, self, t, self.Data) end
      self.Finished = fin
    end
    return a
  end
  -- (las cajas de choque de un modelo —PhysCollide—: sirven para trazar contra una caja)
  local PC = {}; PC.__index = PC
  function PC:IsValid() return not self.borrado end
  function PC:Destroy() self.borrado = true end
  function PC:TraceBox(org, ang, ini, fin, mn, mx)
    local lo, hi = self.mn, self.mx
    local d = fin - ini; local t0, t1 = 0, 1
    for _, ax in ipairs({ "x", "y", "z" }) do
      local o = ini[ax] - org[ax]
      if math.abs(d[ax]) < 1e-9 then if o < lo[ax] or o > hi[ax] then return false end
      else local a, b = (lo[ax] - o) / d[ax], (hi[ax] - o) / d[ax]; if a > b then a, b = b, a end t0 = math.max(t0, a); t1 = math.min(t1, b); if t0 > t1 then return false end end
    end
    return ini + d * t0, Vector(0, 0, 1), t0
  end
  function CreatePhysCollideBox(mn, mx) return setmetatable({ mn = mn, mx = mx }, PC) end
  function CreatePhysCollidesFromModel(mdl)
    local e = ents.Create and ents.Create("prop_physics")
    local mn, mx = Vector(-8, -8, -8), Vector(8, 8, 8)
    if IsValid(e) then e:SetModel(mdl); local a, b = e:GetModelBounds(); if a then mn, mx = a, b end e:Remove() end
    return { setmetatable({ mn = mn, mx = mx }, PC) }
  end
  RegisterMetaTable("PhysCollide", PC)

  -- (los colores: HSL, HWB, hexadecimal y los métodos de Color de la wiki)
  local function hsl_de(r, g, b)
    r, g, b = r / 255, g / 255, b / 255
    local mx, mn = math.max(r, g, b), math.min(r, g, b); local l = (mx + mn) / 2
    if mx == mn then return 0, 0, l end
    local d = mx - mn; local s = l > 0.5 and d / (2 - mx - mn) or d / (mx + mn)
    local h = mx == r and (g - b) / d + (g < b and 6 or 0) or (mx == g and (b - r) / d + 2 or (r - g) / d + 4)
    return h * 60, s, l
  end
  function ColorToHSL(c) return hsl_de(c.r, c.g, c.b) end
  function HSLToColor(h, s, l)
    h = (h % 360) / 360
    local function f(p, q, t) if t < 0 then t = t + 1 end if t > 1 then t = t - 1 end if t < 1 / 6 then return p + (q - p) * 6 * t end if t < 1 / 2 then return q end if t < 2 / 3 then return p + (q - p) * (2 / 3 - t) * 6 end return p end
    if s == 0 then local v = math.Round(l * 255) return Color(v, v, v) end
    local q = l < 0.5 and l * (1 + s) or l + s - l * s; local p = 2 * l - q
    return Color(math.Round(f(p, q, h + 1 / 3) * 255), math.Round(f(p, q, h) * 255), math.Round(f(p, q, h - 1 / 3) * 255))
  end
  function HWBToColor(h, w, b)
    if w + b >= 1 then local g = math.Round(w / (w + b) * 255) return Color(g, g, g) end
    local c = HSVToColor(h, 1, 1)
    local k = 1 - w - b
    return Color(math.Round(c.r * k + w * 255), math.Round(c.g * k + w * 255), math.Round(c.b * k + w * 255))
  end
  function HexToColor(s)
    s = string.gsub(tostring(s), "#", "")
    if #s == 3 or #s == 4 then s = string.gsub(s, "(%x)", "%1%1") end
    local r, g, b, a = tonumber(s:sub(1, 2), 16), tonumber(s:sub(3, 4), 16), tonumber(s:sub(5, 6), 16), tonumber(s:sub(7, 8), 16)
    return Color(r or 255, g or 255, b or 255, a or 255)
  end
  function NamedColor(n) local sk = derma and derma.GetDefaultSkin and derma.GetDefaultSkin() local c = sk and sk.Colours and sk.Colours[n] return c or Color(255, 255, 255) end
  local COL = getmetatable(Color(0, 0, 0)) or FindMetaTable("Color")
  if COL then
    function COL:SetUnpacked(r, g, b, a) self.r, self.g, self.b, self.a = r or 255, g or 255, b or 255, a or 255 end
    function COL:Lerp(o, t) return Color(Lerp(t, self.r, o.r), Lerp(t, self.g, o.g), Lerp(t, self.b, o.b), Lerp(t, self.a, o.a)) end
    function COL:ToHex(alfa) local s = string.format("#%02x%02x%02x", self.r, self.g, self.b) if alfa then s = s .. string.format("%02x", self.a) end return s end
    function COL:ToHSL() return ColorToHSL(self) end
    function COL:ToHSV() return ColorToHSV(self) end
    function COL:ToHWB() local h, s, v = ColorToHSV(self) return h, (1 - s) * v, 1 - v end
    local function poner(c, n) c.r, c.g, c.b = n.r, n.g, n.b end
    function COL:GetHue() return (ColorToHSV(self)) end
    function COL:GetSaturation() local _, s = ColorToHSV(self) return s end
    function COL:GetBrightness() local _, _, v = ColorToHSV(self) return v end
    function COL:GetLightness() local _, _, l = ColorToHSL(self) return l end
    function COL:GetWhiteness() local _, w = self:ToHWB() return w end
    function COL:GetBlackness() local _, _, b = self:ToHWB() return b end
    function COL:SetHue(x) local _, s, v = ColorToHSV(self) poner(self, HSVToColor(x, s, v)) end
    function COL:SetSaturation(x) local h, _, v = ColorToHSV(self) poner(self, HSVToColor(h, math.Clamp(x, 0, 1), v)) end
    function COL:SetBrightness(x) local h, s = ColorToHSV(self) poner(self, HSVToColor(h, s, math.Clamp(x, 0, 1))) end
    function COL:SetLightness(x) local h, s = ColorToHSL(self) poner(self, HSLToColor(h, s, math.Clamp(x, 0, 1))) end
    function COL:SetWhiteness(x) local h, _, b = self:ToHWB() poner(self, HWBToColor(h, math.Clamp(x, 0, 1), b)) end
    function COL:SetBlackness(x) local h, w = self:ToHWB() poner(self, HWBToColor(h, w, math.Clamp(x, 0, 1))) end
    function COL:AddHue(x) self:SetHue(self:GetHue() + x) end
    function COL:AddSaturation(x) self:SetSaturation(self:GetSaturation() + x) end
    function COL:AddBrightness(x) self:SetBrightness(self:GetBrightness() + x) end
    function COL:AddLightness(x) self:SetLightness(self:GetLightness() + x) end
    function COL:AddWhiteness(x) self:SetWhiteness(self:GetWhiteness() + x) end
    function COL:AddBlackness(x) self:SetBlackness(self:GetBlackness() + x) end
  end

  -- (DEFINE_BASECLASS fuera de su forma de siempre —el preprocesador cubre DEFINE_BASECLASS(x) y DEFINE_BASECLASS "x"—)
  function DEFINE_BASECLASS(n) BaseClass = baseclass.Get(n) return BaseClass end
  -- (module como función —la llamada de siempre la resuelve el compilador y el archivo queda con la tabla de entorno—)
  function module(n, ...)
    local t = _G; for p in string.gmatch(n, "[^%.]+") do t[p] = t[p] or {}; t = t[p] end
    t._NAME = n; t._M = t; package.loaded[n] = t
    for _, f in ipairs({ ... }) do if type(f) == "function" then f(t) end end
    return t
  end
  -- (math)
  math.tau = math.tau or math.pi * 2
  function math.Factorial(n) local r = 1 for i = 2, n do r = r * i end return r end
  function math.Sign(x) if x > 0 then return 1 elseif x < 0 then return -1 end return 0 end
  function math.QuadraticBezier(t, a, b, c) local u = 1 - t return a * (u * u) + b * (2 * u * t) + c * (t * t) end
  function math.CubicBezier(t, a, b, c, d) local u = 1 - t return a * (u * u * u) + b * (3 * u * u * t) + c * (3 * u * t * t) + d * (t * t * t) end
  function math.calcBSplineN(i, k, t, tk)
    if k == 1 then if tk[i] <= t and t < tk[i + 1] then return 1 end return 0 end
    local a, b = 0, 0
    local d1 = tk[i + k - 1] - tk[i]; if d1 ~= 0 then a = (t - tk[i]) / d1 * math.calcBSplineN(i, k - 1, t, tk) end
    local d2 = tk[i + k] - tk[i + 1]; if d2 ~= 0 then b = (tk[i + k] - t) / d2 * math.calcBSplineN(i + 1, k - 1, t, tk) end
    return a + b
  end
  -- (las curvas de math.ease: las de easings.net)
  local E = {}; local pi = math.pi; local c1, c2, c3, c4, c5 = 1.70158, 1.70158 * 1.525, 2.70158, 2 * math.pi / 3, 2 * math.pi / 4.5
  local function rebote(x) local n, d = 7.5625, 2.75 if x < 1 / d then return n * x * x elseif x < 2 / d then x = x - 1.5 / d return n * x * x + 0.75 elseif x < 2.5 / d then x = x - 2.25 / d return n * x * x + 0.9375 end x = x - 2.625 / d return n * x * x + 0.984375 end
  E.InSine = function(x) return 1 - math.cos(x * pi / 2) end; E.OutSine = function(x) return math.sin(x * pi / 2) end; E.InOutSine = function(x) return -(math.cos(pi * x) - 1) / 2 end
  E.InQuad = function(x) return x * x end; E.OutQuad = function(x) return 1 - (1 - x) ^ 2 end; E.InOutQuad = function(x) return x < 0.5 and 2 * x * x or 1 - (-2 * x + 2) ^ 2 / 2 end
  E.InCubic = function(x) return x ^ 3 end; E.OutCubic = function(x) return 1 - (1 - x) ^ 3 end; E.InOutCubic = function(x) return x < 0.5 and 4 * x ^ 3 or 1 - (-2 * x + 2) ^ 3 / 2 end
  E.InQuart = function(x) return x ^ 4 end; E.OutQuart = function(x) return 1 - (1 - x) ^ 4 end; E.InOutQuart = function(x) return x < 0.5 and 8 * x ^ 4 or 1 - (-2 * x + 2) ^ 4 / 2 end
  E.InQuint = function(x) return x ^ 5 end; E.OutQuint = function(x) return 1 - (1 - x) ^ 5 end; E.InOutQuint = function(x) return x < 0.5 and 16 * x ^ 5 or 1 - (-2 * x + 2) ^ 5 / 2 end
  E.InExpo = function(x) return x == 0 and 0 or 2 ^ (10 * x - 10) end; E.OutExpo = function(x) return x == 1 and 1 or 1 - 2 ^ (-10 * x) end
  E.InOutExpo = function(x) if x == 0 or x == 1 then return x end return x < 0.5 and 2 ^ (20 * x - 10) / 2 or (2 - 2 ^ (-20 * x + 10)) / 2 end
  E.InCirc = function(x) return 1 - math.sqrt(1 - x * x) end; E.OutCirc = function(x) return math.sqrt(1 - (x - 1) ^ 2) end
  E.InOutCirc = function(x) return x < 0.5 and (1 - math.sqrt(1 - (2 * x) ^ 2)) / 2 or (math.sqrt(1 - (-2 * x + 2) ^ 2) + 1) / 2 end
  E.InBack = function(x) return c3 * x ^ 3 - c1 * x * x end; E.OutBack = function(x) return 1 + c3 * (x - 1) ^ 3 + c1 * (x - 1) ^ 2 end
  E.InOutBack = function(x) return x < 0.5 and ((2 * x) ^ 2 * ((c2 + 1) * 2 * x - c2)) / 2 or ((2 * x - 2) ^ 2 * ((c2 + 1) * (x * 2 - 2) + c2) + 2) / 2 end
  E.InElastic = function(x) if x == 0 or x == 1 then return x end return -2 ^ (10 * x - 10) * math.sin((x * 10 - 10.75) * c4) end
  E.OutElastic = function(x) if x == 0 or x == 1 then return x end return 2 ^ (-10 * x) * math.sin((x * 10 - 0.75) * c4) + 1 end
  E.InOutElastic = function(x) if x == 0 or x == 1 then return x end return x < 0.5 and -(2 ^ (20 * x - 10) * math.sin((20 * x - 11.125) * c5)) / 2 or (2 ^ (-20 * x + 10) * math.sin((20 * x - 11.125) * c5)) / 2 + 1 end
  E.OutBounce = rebote; E.InBounce = function(x) return 1 - rebote(1 - x) end
  E.InOutBounce = function(x) return x < 0.5 and (1 - rebote(1 - 2 * x)) / 2 or (1 + rebote(2 * x - 1)) / 2 end
  math.ease = E

  -- (table, string, utf8, debug, jit)
  function table.foreach(t, f) for k, v in pairs(t) do local r = f(k, v) if r ~= nil then return r end end end
  function table.foreachi(t, f) for i = 1, #t do local r = f(i, t[i]) if r ~= nil then return r end end end
  function table.move(a, f, e, t, b) b = b or a if e >= f then if t > f or t > e or a ~= b then for i = 0, e - f do b[t + i] = a[f + i] end else for i = e - f, 0, -1 do b[t + i] = a[f + i] end end end return b end
  function table.CollapseKeyValue(t) local r = {} for _, v in pairs(t) do r[v.Key] = v.Value end return r end
  string.gfind = string.gfind or string.gmatch
  function string.NiceName(s) s = string.gsub(tostring(s), "_", " ") return (string.gsub(s, "(%a)([%w']*)", function(a, b) return string.upper(a) .. b end)) end
  utf8.charpattern = utf8.charpattern or "[%z\1-\127\194-\244][\128-\191]*"
  function debug.Trace() print(debug.traceback("Trace:", 2)) end
  debug.getfenv = debug.getfenv or getfenv; debug.setfenv = debug.setfenv or setfenv
  debug.gethook = debug.gethook or nada; debug.setlocal = debug.setlocal or nada; debug.setupvalue = debug.setupvalue or nada
  debug.upvalueid = debug.upvalueid or function(f, i) return tostring(f) .. ":" .. tostring(i) end
  debug.upvaluejoin = debug.upvaluejoin or nada; debug.debug = debug.debug or nada
  jit.attach = jit.attach or nada; jit.status = jit.status or function() return true end; jit.version_num = jit.version_num or 20100

  -- (dragndrop: arrastrar paneles; en el celular no se arrastra entre paneles)
  dragndrop = dragndrop or {}
  for _, k in ipairs({ "Clear", "Drop", "HandleDroppedInGame", "HoverThink", "StartDragging", "StopDragging", "Think", "UpdateReceiver", "CallReceiverFunction" }) do dragndrop[k] = dragndrop[k] or nada end
  dragndrop.IsDragging = dragndrop.IsDragging or function() return false end
  dragndrop.GetDroppable = dragndrop.GetDroppable or function() return nil end

  -- (gmsave, saverestore, hammer, menu, usermessage, concommand, cvars, weapons, scripted_ents, list, team, player_manager)
  gmsave = gmsave or {}
  for _, k in ipairs({ "LoadMap", "PlayerLoad", "PlayerSave", "SaveMap" }) do gmsave[k] = gmsave[k] or nada end
  gmsave.ShouldSaveEntity = gmsave.ShouldSaveEntity or function(e, t) return true end
  saverestore = saverestore or {}
  saverestore.LoadGlobal = saverestore.LoadGlobal or nada; saverestore.SaveGlobal = saverestore.SaveGlobal or nada
  saverestore.WritableKeysInTable = saverestore.WritableKeysInTable or function(t) local r = {} for k, v in pairs(t) do local tp = type(v) if tp ~= "function" and tp ~= "userdata" and tp ~= "thread" then r[#r + 1] = k end end return r end
  hammer = hammer or {}; hammer.SendCommand = hammer.SendCommand or nada
  menu = menu or {}; menu.RecordFrame = menu.RecordFrame or nada
  usermessage = usermessage or {}; usermessage.IncomingMessage = usermessage.IncomingMessage or nada
  concommand.AutoComplete = concommand.AutoComplete or function() return nil end
  cvars.OnConVarChanged = cvars.OnConVarChanged or nada
  weapons.OnLoaded = weapons.OnLoaded or nada
  scripted_ents.OnLoaded = scripted_ents.OnLoaded or nada
  function scripted_ents.GetMember(c, k) local t = scripted_ents.GetStored and scripted_ents.GetStored(c) t = t and (t.t or t) if t then return t[k] end end
  function list.GetEntry(l, k) local t = list.GetForEdit and list.GetForEdit(l) or list.Get(l) return t and t[k] end
  function list.RemoveEntry(l, k) local t = list.GetForEdit and list.GetForEdit(l) if t then t[k] = nil end end
  local equipos = {}
  function team.SetColor(i, c) equipos[i] = c local t = team.GetAllTeams and team.GetAllTeams() if t and t[i] then t[i].Color = c end end
  function team.TotalDeaths(i) local n = 0 for _, p in ipairs(team.GetPlayers and team.GetPlayers(i) or {}) do n = n + p:Deaths() end return n end
  function team.GetSpawnPoints(i) return {} end
  function team.GetSpawnPoint(i) return nil end
  function player_manager.GetAllPlayerModels() return list.Get("PlayerOptionsModel") end
  function player_manager.RemoveValidModel(n) local t = list.GetForEdit and list.GetForEdit("PlayerOptionsModel") if t then t[n] = nil end end

  -- (net: la tabla de los que reciben; net.ReadHeader/ReadVars/WriteVars como en GMod)
  function net.ReadHeader() return net.ReadUInt(16) end
  net.ReadVars = net.ReadVars or { [TYPE_NIL] = function() return nil end, [TYPE_STRING] = net.ReadString, [TYPE_NUMBER] = net.ReadDouble, [TYPE_TABLE] = net.ReadTable,
    [TYPE_BOOL] = net.ReadBool, [TYPE_ENTITY] = net.ReadEntity, [TYPE_VECTOR] = net.ReadVector, [TYPE_ANGLE] = net.ReadAngle, [TYPE_MATRIX] = net.ReadMatrix, [TYPE_COLOR] = net.ReadColor }
  net.WriteVars = net.WriteVars or { [TYPE_NIL] = function() end, [TYPE_STRING] = function(t, v) net.WriteUInt(t, 8) net.WriteString(v) end, [TYPE_NUMBER] = function(t, v) net.WriteUInt(t, 8) net.WriteDouble(v) end,
    [TYPE_TABLE] = function(t, v) net.WriteUInt(t, 8) net.WriteTable(v) end, [TYPE_BOOL] = function(t, v) net.WriteUInt(t, 8) net.WriteBool(v) end, [TYPE_ENTITY] = function(t, v) net.WriteUInt(t, 8) net.WriteEntity(v) end,
    [TYPE_VECTOR] = function(t, v) net.WriteUInt(t, 8) net.WriteVector(v) end, [TYPE_ANGLE] = function(t, v) net.WriteUInt(t, 8) net.WriteAngle(v) end }

  -- (util.worldpicker: elegir un punto del mundo con el próximo clic)
  util.worldpicker = util.worldpicker or {}
  do local wp = util.worldpicker; local activo, cb
    function wp.Start(f) activo, cb = true, f end
    function wp.Active() return activo == true end
    function wp.Finish(tr) activo = false; if cb then local f = cb; cb = nil; f(tr) end end
  end

  -- (GWEN: las partes del skin de GMod; sin su textura se dibujan con un color parejo —#166 los dibuja con el skin—)
  GWEN = GWEN or {}
  local function caja(c) return function(x, y, w, h, col) surface.SetDrawColor(col or c) surface.DrawRect(x, y, w, h) end end
  GWEN.CreateTextureBorder = GWEN.CreateTextureBorder or function() return caja(Color(200, 200, 200)) end
  GWEN.CreateTextureNormal = GWEN.CreateTextureNormal or function() return caja(Color(200, 200, 200)) end
  GWEN.CreateTextureCentered = GWEN.CreateTextureCentered or function() return caja(Color(200, 200, 200)) end
  GWEN.TextureColor = GWEN.TextureColor or function() return Color(255, 255, 255) end

  -- (markup: texto con <font=...> y <color=r,g,b,a>, partido en renglones de un ancho)
  markup = markup or {}
  local MO = {}; MO.__index = MO
  function MO:GetWidth() return self.w end
  function MO:GetHeight() return self.h end
  function MO:GetMaxWidth() return self.maxw or self.w end
  function MO:Size() return self.w, self.h end
  function MO:Draw(x, y, ax, ay, alfa)
    ax, ay = ax or TEXT_ALIGN_LEFT, ay or TEXT_ALIGN_TOP
    if ax == TEXT_ALIGN_CENTER then x = x - self.w / 2 elseif ax == TEXT_ALIGN_RIGHT then x = x - self.w end
    if ay == TEXT_ALIGN_CENTER then y = y - self.h / 2 elseif ay == TEXT_ALIGN_BOTTOM then y = y - self.h end
    for _, b in ipairs(self.bloques) do
      local c = b.color; if alfa then c = Color(c.r, c.g, c.b, alfa) end
      surface.SetFont(b.font) surface.SetTextColor(c) surface.SetTextPos(x + b.x, y + b.y) surface.DrawText(b.texto)
    end
  end
  RegisterMetaTable("MarkupObject", MO)
  function markup.Escape(s) return (string.gsub(string.gsub(string.gsub(tostring(s), "&", "&amp;"), "<", "&lt;"), ">", "&gt;")) end
  function markup.Color(c) return string.format("%d,%d,%d,%d", c.r, c.g, c.b, c.a or 255) end
  function markup.Parse(txt, maxw)
    local o = setmetatable({ bloques = {}, w = 0, h = 0, maxw = maxw }, MO)
    local fuentes, colores = { "DermaDefault" }, { Color(255, 255, 255) }
    local x, y, alto = 0, 0, 0
    local function partir(s)
      local f, c = fuentes[#fuentes], colores[#colores]
      surface.SetFont(f)
      s = string.gsub(string.gsub(string.gsub(s, "&lt;", "<"), "&gt;", ">"), "&amp;", "&")
      for pedazo, salto in string.gmatch(s .. "\n", "([^\n]*)(\n?)") do
        if pedazo ~= "" then
          for pal in string.gmatch(pedazo, "%s*%S+") do
            local w, h = surface.GetTextSize(pal); alto = math.max(alto, h)
            if maxw and x > 0 and x + w > maxw then x = 0; y = y + alto; pal = string.gsub(pal, "^%s+", ""); w = surface.GetTextSize(pal) end
            o.bloques[#o.bloques + 1] = { texto = pal, font = f, color = c, x = x, y = y }
            x = x + w; o.w = math.max(o.w, x)
          end
        end
        if salto ~= "" and pedazo ~= nil then local _, h = surface.GetTextSize("W"); alto = math.max(alto, h); x = 0; y = y + alto; alto = 0 end
      end
    end
    local i = 1; txt = tostring(txt)
    while i <= #txt do
      local a, b, cierre, tag, val = string.find(txt, "<(/?)(%a+)=?([^>]*)>", i)
      if not a then partir(string.sub(txt, i)) break end
      if a > i then partir(string.sub(txt, i, a - 1)) end
      tag = string.lower(tag)
      if cierre == "/" then
        if (tag == "font" or tag == "face") and #fuentes > 1 then table.remove(fuentes) elseif (tag == "color" or tag == "colour") and #colores > 1 then table.remove(colores) end
      elseif tag == "font" or tag == "face" then fuentes[#fuentes + 1] = val
      elseif tag == "color" or tag == "colour" then
        local r, g, bb, al = string.match(val, "(%d+)%s*,%s*(%d+)%s*,%s*(%d+)%s*,?%s*(%d*)")
        colores[#colores + 1] = r and Color(tonumber(r), tonumber(g), tonumber(bb), tonumber(al) or 255) or (_G[val] or Color(255, 255, 255))
      end
      i = b + 1
    end
    local _, h = surface.GetTextSize("W"); o.h = y + math.max(alto, h)
    return o
  end

  -- (las herramientas de la Tool Gun: lo que le faltaba al objeto de herramienta)
  local T = __ToolObj
  function T:Create() local o = setmetatable({}, { __index = self }); o.Mode = nil; o.SWEP = nil; o.Owner = nil; o.ClientConVar = {}; o.ServerConVar = {}; o.Objects = {}; o.Stage = 0; o.Message = "start"; o.LastMessage = 0; o.AllowedCVar = 0 return o end
  function T:GetHelpText() return "#tool." .. tostring(self.Mode) .. "." .. tostring(self:GetStage()) end
  function T:UpdateData() self:SetStage(self:NumObjects()) end
  function T:RebuildControlPanel(...) local cp = controlpanel and controlpanel.Get and controlpanel.Get(self.Mode) if cp and self.BuildCPanel then cp:ClearControls() self.BuildCPanel(cp, ...) end end

  -- (el halo de GMod se dibuja en PostDrawEffects con el nombre RenderHalos: Wiremod lo busca para engancharse)
  if hook.GetTable().PostDrawEffects == nil or hook.GetTable().PostDrawEffects.RenderHalos == nil then hook.Add("PostDrawEffects", "RenderHalos", function() if halo and halo.Render then halo.Render() end end) end
end

-- ---------- Entity, Player, PhysObj, Vehicle y Weapon: lo que faltaba de la wiki ----------
do
  local E, P, PH, V, W = FindMetaTable("Entity"), FindMetaTable("Player"), FindMetaTable("PhysObj"), FindMetaTable("Vehicle"), FindMetaTable("Weapon")
  local function nada() end
  local function def(t, k, f) if t and rawget(t, k) == nil then rawset(t, k, f) end end
  local function forzar(t, k, f) if t then rawset(t, k, f) end end
  -- (lo guardado de cada entidad: en su tabla, con prefijo para no pisar al addon)
  local function dato(k, d) return function(s) local v = s["__jx_" .. k] if v == nil then return d end return v end end
  local function poner(k) return function(s, v) s["__jx_" .. k] = v end end

  -- CallOnRemove / DeleteOnRemove: antes no hacían nada; ahora corren al borrarse la entidad (EntityRemoved)
  forzar(E, "CallOnRemove", function(s, id, f, ...) local t = s.__jx_alborrar or {} t[id] = { f, { ... } } s.__jx_alborrar = t end)
  forzar(E, "RemoveCallOnRemove", function(s, id) if s.__jx_alborrar then s.__jx_alborrar[id] = nil end end)
  forzar(E, "DeleteOnRemove", function(s, o) local t = s.__jx_borrarcon or {} t[o] = true s.__jx_borrarcon = t end)
  forzar(E, "DontDeleteOnRemove", function(s, o) if s.__jx_borrarcon then s.__jx_borrarcon[o] = nil end end)
  hook.Add("EntityRemoved", "__jx_alborrar", function(e)
    local t = e.__jx_alborrar
    if t then e.__jx_alborrar = nil for _, c in pairs(t) do local ok, err = pcall(c[1], e, unpack(c[2])) if not ok then ErrorNoHalt(tostring(err) .. "\n") end end end
    local b = e.__jx_borrarcon
    if b then e.__jx_borrarcon = nil for o in pairs(b) do if IsValid(o) then o:Remove() end end end
  end)

  -- Fire / Input: las entradas de Source (Kill, Ignite, SetHealth, Break, Use, Color, Skin, SetParent, EnableMotion...)
  local function fisica(s) return s.GetPhysicsObject and s:GetPhysicsObject() end
  local ENTRADAS = {
    kill = function(s) s:Remove() end, killhierarchy = function(s) s:Remove() end,
    ignite = function(s, p) if s.Ignite then s:Ignite(tonumber(p) or 10) end end, ignitelifetime = function(s, p) if s.Ignite then s:Ignite(tonumber(p) or 10) end end,
    extinguish = function(s) if s.Extinguish then s:Extinguish() end end,
    sethealth = function(s, p) s:SetHealth(tonumber(p) or 0) if s:Health() <= 0 and s.TakeDamage then s:TakeDamage(1) end end,
    addhealth = function(s, p) s:SetHealth(s:Health() + (tonumber(p) or 0)) end,
    removehealth = function(s, p) if s.TakeDamage then s:TakeDamage(tonumber(p) or 0) else s:SetHealth(s:Health() - (tonumber(p) or 0)) end end,
    ["break"] = function(s) if s.TakeDamage then s:TakeDamage(math.max(s:Health(), 1) * 10 + 1000) end end,
    use = function(s, p, a, c) if s.Use then s:Use(IsValid(a) and a or s, IsValid(c) and c or s) end end,
    enablemotion = function(s) local f = fisica(s) if IsValid(f) then f:EnableMotion(true) f:Wake() end end,
    disablemotion = function(s) local f = fisica(s) if IsValid(f) then f:EnableMotion(false) end end,
    wake = function(s) local f = fisica(s) if IsValid(f) then f:Wake() end end, sleep = function(s) local f = fisica(s) if IsValid(f) then f:Sleep() end end,
    setparent = function(s, p) local o = ents.FindByName and ents.FindByName(p or "")[1] if IsValid(o) then s:SetParent(o) end end,
    clearparent = function(s) s:SetParent(nil) end,
    color = function(s, p) local r, g, b = string.match(p or "", "(%d+)%s+(%d+)%s+(%d+)") if r then local c = s:GetColor() s:SetColor(Color(tonumber(r), tonumber(g), tonumber(b), c.a)) end end,
    alpha = function(s, p) local c = s:GetColor() s:SetRenderMode(RENDERMODE_TRANSCOLOR) s:SetColor(Color(c.r, c.g, c.b, tonumber(p) or 255)) end,
    skin = function(s, p) s:SetSkin(tonumber(p) or 0) end, setbodygroup = function(s, p) s:SetBodygroup(0, tonumber(p) or 0) end,
    setanimation = function(s, p) local q = s:LookupSequence(p or "") if q and q >= 0 then s:ResetSequence(q) end end,
    setdefaultanimation = function(s, p) s.__jx_animdef = p end, setplaybackrate = function(s, p) s:SetPlaybackRate(tonumber(p) or 1) end,
    enable = function(s) s.__jx_apagado = false end, disable = function(s) s.__jx_apagado = true end,
    turnon = function(s) s.__jx_apagado = false if s.SetOn then s:SetOn(true) end end, turnoff = function(s) s.__jx_apagado = true if s.SetOn then s:SetOn(false) end end,
    toggle = function(s) s.__jx_apagado = not s.__jx_apagado if s.SetOn then s:SetOn(not s.__jx_apagado) end end,
    addoutput = function(s, p) local k, v = string.match(p or "", "^(%S+)%s+(.*)$") if k and s.SetKeyValue then s:SetKeyValue(k, v) end end,
    setmass = function(s, p) local f = fisica(s) if IsValid(f) then f:SetMass(tonumber(p) or 1) end end,
    becomeragdoll = function(s) if s.BecomeRagdoll then s:BecomeRagdoll(DamageInfo()) end end,
    dissolve = function(s) s:Dissolve() end,
  }
  local function entrada(s, nombre, act, llama, p)
    if not IsValid(s) then return false end
    if hook.Run("AcceptInput", s, nombre, act, llama, p) == true then return true end
    if s.AcceptInput and s:AcceptInput(nombre, act, llama, p) == true then return true end
    local f = ENTRADAS[string.lower(tostring(nombre))]
    if f then f(s, p, act, llama) return true end
    return false
  end
  forzar(E, "Input", function(s, nombre, act, llama, p) return entrada(s, nombre, act, llama, p) end)
  -- (el tipo de uso: lo lee la tecla E del juego —SIMPLE_USE una vez, CONTINUOUS_USE mientras se aprieta, ONOFF_USE al apretar y soltar—)
  forzar(E, "SetUseType", function(s, t) s.__jx_usetype = t end)
  forzar(E, "Fire", function(s, nombre, p, demora, act, llama)
    demora = tonumber(demora) or 0
    if demora > 0 then timer.Simple(demora, function() entrada(s, nombre, act, llama, p) end) else entrada(s, nombre, act, llama, p) end
  end)

  -- (las capas y los gestos: se guardan —la animación de capas la hace el juego con la secuencia principal—)
  local con_capas = setmetatable({}, { __mode = "k" })
  local function capas(s) local t = s.__jx_capas if not t then t = {} s.__jx_capas = t end con_capas[s] = true return t end
  local function nueva_capa(s, seq, act, autokill) local t = capas(s) local i = #t for k = 0, 15 do if not t[k] then i = k break end end
    t[i] = { seq = seq or -1, act = act, cycle = 0, weight = 1, rate = 1, dur = (seq and seq >= 0 and s.SequenceDuration and s:SequenceDuration(seq)) or 1, loop = false, prio = 0, autokill = autokill ~= false, t0 = CurTime() } return i end
  def(E, "AddGesture", function(s, act, autokill) local seq = s:SelectWeightedSequence(act) return nueva_capa(s, seq, act, autokill) end)
  def(E, "AddGestureSequence", function(s, seq, autokill) return nueva_capa(s, seq, nil, autokill) end)
  def(E, "AddLayeredSequence", function(s, seq, prio) local i = nueva_capa(s, seq, nil, true) capas(s)[i].prio = prio or 0 return i end)
  def(E, "RestartGesture", function(s, act, addifmissing, autokill) for i, c in pairs(capas(s)) do if c.act == act then c.cycle = 0 c.t0 = CurTime() return end end if addifmissing ~= false then s:AddGesture(act, autokill) end end)
  def(E, "RemoveGesture", function(s, act) for i, c in pairs(capas(s)) do if c.act == act then capas(s)[i] = nil end end end)
  def(E, "RemoveAllGestures", function(s) s.__jx_capas = {} end)
  def(E, "RemoveLayer", function(s, i) capas(s)[i] = nil end)
  def(E, "IsPlayingGesture", function(s, act) for _, c in pairs(capas(s)) do if c.act == act then return true end end return false end)
  def(E, "FindGestureLayer", function(s, act) for i, c in pairs(capas(s)) do if c.act == act then return i end end return -1 end)
  def(E, "FindGestureSequenceLayer", function(s, seq) for i, c in pairs(capas(s)) do if c.seq == seq then return i end end return -1 end)
  def(E, "IsValidLayer", function(s, i) return capas(s)[i] ~= nil end)
  for _, k in ipairs({ "Cycle", "Duration", "PlaybackRate", "Sequence", "Weight" }) do
    local campo = ({ Cycle = "cycle", Duration = "dur", PlaybackRate = "rate", Sequence = "seq", Weight = "weight" })[k]
    def(E, "GetLayer" .. k, function(s, i) local c = capas(s)[i] return c and c[campo] or 0 end)
    def(E, "SetLayer" .. k, function(s, i, v) local c = capas(s)[i] if c then c[campo] = v end end)
  end
  for _, k in ipairs({ "Autokill", "BlendIn", "BlendOut", "Looping", "Priority" }) do def(E, "SetLayer" .. k, function(s, i, v) local c = capas(s)[i] if c then c[string.lower(k)] = v end end) end
  hook.Add("Think", "__jx_capas", function()
    for e in pairs(con_capas) do
      local t = IsValid(e) and e.__jx_capas
      if not t or next(t) == nil then con_capas[e] = nil end
      if t then for i, c in pairs(t) do
        c.cycle = c.cycle + FrameTime() * (c.rate or 1) / math.max(c.dur or 1, 0.01)
        if c.cycle >= 1 then if c.looping then c.cycle = c.cycle % 1 elseif c.autokill then t[i] = nil else c.cycle = 1 end end
      end end
    end
  end)

  -- (lo que se guarda y se devuelve tal cual: banderas, controladores, flags, la sombra, etc.)
  for k, d in pairs({ SolidFlags = 0, EFlagsJX = 0, CustomCollisionCheck = false, Persistent = false, UnFreezable = false, RenderFX = 0, LightingOriginEntity = NULL,
    ParentPhysNum = 0, ManipulateBoneJiggleJX = 0, NetworkAnglesJX = false, ShouldServerRagdoll = false, AnimTime = 0, Predictable = false }) do
    def(E, "Get" .. k, dato(k, d)) def(E, "Set" .. k, poner(k))
  end
  def(E, "AddSolidFlags", function(s, f) s.__jx_SolidFlags = bit.bor(s:GetSolidFlags(), f) end)
  def(E, "RemoveSolidFlags", function(s, f) s.__jx_SolidFlags = bit.band(s:GetSolidFlags(), bit.bnot(f)) end)
  def(E, "GetEFlags", function(s) return s.__jx_eflags or 0 end)
  def(E, "SetSpawnFlags", function(s, f) s.__jx_spawnflags = f end)
  def(E, "AddSpawnFlags", function(s, f) s.__jx_spawnflags = bit.bor(s.__jx_spawnflags or (s.GetSpawnFlags and s:GetSpawnFlags()) or 0, f) end)
  def(E, "RemoveSpawnFlags", function(s, f) s.__jx_spawnflags = bit.band(s.__jx_spawnflags or (s.GetSpawnFlags and s:GetSpawnFlags()) or 0, bit.bnot(f)) end)
  def(E, "GetManipulateBoneJiggle", function(s, b) return (s.__jx_jiggle or {})[b] or 0 end)
  def(E, "ManipulateBoneJiggle", function(s, b, v) s.__jx_jiggle = s.__jx_jiggle or {} s.__jx_jiggle[b] = v end)
  def(E, "GetBoneController", function(s, i) return (s.__jx_ctrl or {})[i] or 0 end)
  def(E, "SetBoneController", function(s, i, v) s.__jx_ctrl = s.__jx_ctrl or {} s.__jx_ctrl[i] = v end)
  def(E, "SetBoneMatrix", function(s, b, m) s.__jx_huesom = s.__jx_huesom or {} s.__jx_huesom[b] = m end)
  def(E, "SetBonePosition", function(s, b, p, a) s.__jx_huesop = s.__jx_huesop or {} s.__jx_huesop[b] = { p, a } end)
  def(E, "SetEyeTarget", poner("ojo")) def(E, "SetNextClientThink", poner("pensar"))
  def(E, "SetRenderClipPlane", function(s, n, d) s.__jx_corte = { n, d } end) def(E, "SetRenderClipPlaneEnabled", poner("corte_si"))
  def(E, "SetModelName", poner("nombremodelo")) def(E, "SetLegacyTransform", nada) def(E, "SetupPhonemeMappings", nada)
  def(E, "SetWeaponModel", nada) def(E, "SetRagdollAng", nada) def(E, "SetRagdollPos", nada) def(E, "SetRagdollBuildFunction", nada)
  def(E, "SetNetworkVarsFromMapInput", nada) def(E, "SetPhysConstraintObjects", nada) def(E, "SetColor4Part", function(s, r, g, b, a) s:SetColor(Color(r, g, b, a)) end)
  def(E, "GetColor4Part", function(s) local c = s:GetColor() return c.r, c.g, c.b, c.a end)
  for _, k in ipairs({ "CallDTVarProxies", "ClearAllOutputs", "CreateBoneFollowers", "DestroyBoneFollowers", "UpdateBoneFollowers", "EnableConstraints", "InitializeAsClientEntity",
    "PrecacheGibs", "RagdollSolve", "RagdollStopControlling", "RagdollUpdatePhysics", "RemoveInternalConstraint", "UpdateShadow", "UseTriggerBounds", "MakePhysicsObjectAShadow",
    "Blocked", "GibBreakClient", "GibBreakServer", "CopyBoneMatrix", "ForcePlayerDrop", "Respawn" }) do def(E, k, nada) end
  def(E, "Alive", function(s) return s:Health() > 0 end)
  def(E, "CreatedByMap", function(s) return s.MapCreationID and s:MapCreationID() ~= -1 or false end)
  def(E, "GetCreationTime", function(s) return s.__jx_creado or 0 end)
  def(E, "BecomeRagdollOnClient", function() return NULL end)
  def(E, "GetRagdollOwner", function() return NULL end)
  def(E, "GetPhysicsAttacker", function() return NULL end)
  def(E, "GetBaseVelocity", function() return Vector(0, 0, 0) end)
  def(E, "GetGroundSpeedVelocity", function(s) return s:GetVelocity() end)
  def(E, "GetLocalAngularVelocity", function(s) local f = fisica(s) if IsValid(f) then local v = f:GetAngleVelocity() return Angle(v.y, v.z, v.x) end return Angle(0, 0, 0) end)
  def(E, "SetAbsVelocity", function(s, v) if s.SetVelocity then s:SetVelocity(v - s:GetVelocity()) end end)
  def(E, "GetAnimTimeInterval", function() return 0 end)
  def(E, "GetBloodColor", function(s) if s.__jx_sangre then return s.__jx_sangre end if s:IsPlayer() or s:IsNPC() then return BLOOD_COLOR_RED or 0 end return DONT_BLEED or -1 end)
  def(E, "SetBloodColor", poner("sangre"))
  def(E, "GetBoneContents", function() return CONTENTS_SOLID or 1 end) def(E, "GetModelContents", function() return CONTENTS_SOLID or 1 end)
  def(E, "GetBoneSurfaceProp", function() return "default" end)
  def(E, "BoneHasFlag", function() return false end)
  def(E, "BoneLength", function(s, b) local pa = s:GetBoneParent(b) if not pa or pa < 0 then return 0 end local a, c = s:GetBonePosition(b), s:GetBonePosition(pa) return (a and c) and a:Distance(c) or 0 end)
  def(E, "GetChildBones", function(s, b) local r = {} for i = 0, s:GetBoneCount() - 1 do if s:GetBoneParent(i) == b then r[#r + 1] = i end end return r end)
  def(E, "TranslateBoneToPhysBone", function(s, b) local n = s:GetPhysicsObjectCount() return n > 1 and math.min(b, n - 1) or 0 end)
  def(E, "TranslatePhysBoneToBone", function(s, b) return b or 0 end)
  def(E, "GetModelPhysBoneCount", function(s) return s:GetPhysicsObjectCount() end)
  def(E, "GetBrushPlaneCount", function() return 0 end) def(E, "GetBrushSurfaces", function() return {} end) def(E, "GetSubModels", function() return {} end)
  def(E, "GetConstrainedEntities", function(s) return s end)
  def(E, "GetConstrainedPhysObjects", function(s) return fisica(s) end)
  def(E, "IsConstrained", function(s) return constraint and constraint.HasConstraints and constraint.HasConstraints(s) or false end)
  def(E, "IsConstraint", function(s) return string.sub(s:GetClass(), 1, 5) == "phys_" end)
  def(E, "GetEditingData", function(s) return s.__jx_editar or {} end)
  def(E, "GetFlexBounds", function() return 0, 1 end) def(E, "GetFlexIDByName", function() return nil end) def(E, "GetFlexType", function() return "" end)
  def(E, "HasFlexManipulatior", function() return false end)
  def(E, "GetHitBoxCount", function() return 0 end) def(E, "GetHitboxSetCount", function() return 1 end) def(E, "GetHitboxSet", function() return 0, "default" end)
  def(E, "GetHitBoxGroupCount", function() return 1 end) def(E, "GetHitBoxHitGroup", function() return 0 end) def(E, "GetHitBoxBone", function(s, i) return i end)
  def(E, "GetHitBoxBounds", function(s) return s:OBBMins(), s:OBBMaxs() end)
  def(E, "GetMaterialType", function(s) return MAT_CONCRETE or 67 end)
  def(E, "GetModelRadius", function(s) return s:BoundingRadius() end)
  def(E, "GetModelRenderBounds", function(s) return s:GetModelBounds() end)
  def(E, "GetMomentaryRotButtonPos", function() return 0 end)
  def(E, "GetNetworkAngles", function(s) return s:GetAngles() end) def(E, "SetNetworkAngles", function(s, a) s:SetAngles(a) end)
  def(E, "SetNetworkOrigin", function(s, p) s:SetPos(p) end)
  def(E, "GetParentAttachment", function(s) return s.__jx_adj or 0 end)
  def(E, "SetAttachment", function(s, o, a) s:SetParent(o, a) s.__jx_adj = a end)
  def(E, "SetMoveParent", function(s, o) s:SetParent(o) end)
  def(E, "FollowBone", function(s, o, b) s:SetParent(o) s.__jx_hueso = b end)
  local function matriz(pos, ang) local m = Matrix() m:SetAngles(ang) m:SetTranslation(pos) return m end
  def(E, "GetWorldTransformMatrix", function(s) return matriz(s:GetPos(), s:GetAngles()) end)
  def(E, "GetParentWorldTransformMatrix", function(s) local p = s:GetParent() if IsValid(p) then return matriz(p:GetPos(), p:GetAngles()) end return Matrix() end)
  def(E, "GetRenderGroup", function(s) return s.RenderGroup or RENDERGROUP_OPAQUE or 7 end)
  def(E, "GetRotatedAABB", function(s, mn, mx)
    local a = s:GetAngles(); local lo, hi = Vector(math.huge, math.huge, math.huge), Vector(-math.huge, -math.huge, -math.huge)
    for _, x in ipairs({ mn.x, mx.x }) do for _, y in ipairs({ mn.y, mx.y }) do for _, z in ipairs({ mn.z, mx.z }) do
      local v = Vector(x, y, z) v:Rotate(a)
      lo.x, lo.y, lo.z = math.min(lo.x, v.x), math.min(lo.y, v.y), math.min(lo.z, v.z); hi.x, hi.y, hi.z = math.max(hi.x, v.x), math.max(hi.y, v.y), math.max(hi.z, v.z)
    end end end
    return lo, hi
  end)
  def(E, "GetSaveTable", function(s) return { health = s:Health(), m_iHealth = s:Health(), max_health = s:GetMaxHealth(), m_iMaxHealth = s:GetMaxHealth(), classname = s:GetClass(),
    m_iClassname = s:GetClass(), model = s:GetModel(), m_ModelName = s:GetModel(), m_nSkin = s:GetSkin(), m_iName = s:GetName(), targetname = s:GetName(), m_bLocked = false, m_eDoorState = 0,
    m_flCycle = s:GetCycle(), m_vecVelocity = s:GetVelocity(), m_vecAbsOrigin = s:GetPos(), m_angAbsRotation = s:GetAngles(), m_hOwnerEntity = s:GetOwner(), m_hParent = s:GetParent() } end)
  def(E, "GetInternalVariable", function(s, k) return s:GetSaveTable()[k] end)
  def(E, "GetSequenceMoveYaw", function() return 0 end)
  def(E, "GetSequenceVelocity", function(s, q) return Vector(s.GetSequenceGroundSpeed and s:GetSequenceGroundSpeed(q) or 0, 0, 0) end)
  def(E, "IsSequenceFinished", function(s) return s:GetCycle() >= 1 end)
  def(E, "FindTransitionSequence", function(s, a, b) return b end)
  def(E, "GetTouchTrace", function(s) return { Entity = NULL, HitPos = s:GetPos(), HitNormal = Vector(0, 0, 1), Hit = false, Fraction = 1 } end)
  def(E, "GetTransmitWithParent", function() return false end)
  def(E, "GetWorkshopID", function() return nil end)
  def(E, "IsLagCompensated", function() return false end)
  def(E, "IsMarkedForDeletion", function(s) return not IsValid(s) end)
  def(E, "IsWidget", function() return false end)
  def(E, "IsScripted", function(s) local c = s:GetClass() return (scripted_ents.GetStored and scripted_ents.GetStored(c) ~= nil) or (weapons.GetStored and weapons.GetStored(c) ~= nil) or false end)
  def(E, "IsPointInBounds", function(s, p) local l = s:WorldToLocal(p) local a, b = s:OBBMins(), s:OBBMaxs() return l.x >= a.x and l.x <= b.x and l.y >= a.y and l.y <= b.y and l.z >= a.z and l.z <= b.z end)
  def(E, "IsLineOfSightClear", function(s, x)
    local dst = isvector(x) and x or (IsValid(x) and x:WorldSpaceCenter())
    if not dst then return false end
    local org = (s.EyePos and s:EyePos()) or s:WorldSpaceCenter()
    local tr = util.TraceLine({ start = org, endpos = dst, filter = { s, not isvector(x) and x or nil }, mask = MASK_BLOCKLOS or MASK_SOLID })
    return not tr.Hit
  end)
  def(E, "VisibleVec", function(s, p) return s:IsLineOfSightClear(p) end)
  def(E, "TestPVS", function() return true end)
  def(E, "BeingLookedAtByLocalPlayer", function(s) local p = LocalPlayer() if not IsValid(p) then return false end local tr = p:GetEyeTrace() return tr.Entity == s and tr.HitPos:Distance(p:EyePos()) < 256 end)
  def(E, "BodyTarget", function(s) return s:WorldSpaceCenter() end)
  def(E, "HeadTarget", function(s) return s.EyePos and s:EyePos() or s:WorldSpaceCenter() end)
  def(E, "PointAtEntity", function(s, o) if IsValid(o) then s:SetAngles((o:GetPos() - s:GetPos()):Angle()) end end)
  def(E, "AlignAngles", function(s, de, a)
    local m1, m2, m3 = Matrix(), Matrix(), Matrix() m1:SetAngles(a) m2:SetAngles(de) m3:SetAngles(s:GetAngles())
    return (m1 * m2:GetInverseTR() * m3):GetAngles()
  end)
  def(E, "ObjectCaps", function() return 0 end)
  def(E, "PassesDamageFilter", function() return true end) def(E, "PassesFilter", function() return true end)
  def(E, "PlayScene", function() return 0 end)
  def(E, "SnatchModelInstance", function() return false end)
  def(E, "ViewModelIndex", function() return 0 end)
  def(E, "Weapon_SetActivity", nada) def(E, "Weapon_TranslateActivity", function(s, a) return a end)
  def(E, "EmitStepSound", function(s, vol) s:EmitSound("Default.StepLeft", 75, 100, vol or 1) end)
  def(E, "SetEntity", function(s, k, v) s:SetNWEntity(k, v) end)
  def(E, "SetNetworkedNumber", function(s, k, v) s:SetNWFloat(k, v) end)
  def(E, "Dissolve", function(s, tipo, fuerza, org)
    if s.__jx_disuelto then return end s.__jx_disuelto = true
    s:SetRenderMode(RENDERMODE_TRANSCOLOR) s:EmitSound("ambient/energy/zap" .. math.random(1, 3) .. ".wav")
    local f = fisica(s) if IsValid(f) then f:EnableGravity(false) f:AddVelocity(Vector(0, 0, 40)) end
    local t0 = CurTime()
    local id = "__jx_disolver" .. s:EntIndex()
    timer.Create(id, 0.05, 0, function() if not IsValid(s) then timer.Remove(id) return end local k = (CurTime() - t0) / 1.5 local c = s:GetColor()
      if k >= 1 then timer.Remove(id) s:Remove() return end s:SetColor(Color(c.r, c.g, c.b, 255 * (1 - k))) end)
  end)
  def(E, "StartLoopingSound", function(s, snd) local p = CreateSound(s, snd) p:Play() s.__jx_bucles = s.__jx_bucles or {} local i = #s.__jx_bucles + 1 s.__jx_bucles[i] = p return i end)
  def(E, "StopLoopingSound", function(s, i) local p = s.__jx_bucles and s.__jx_bucles[i] if p then p:Stop() s.__jx_bucles[i] = nil end end)
  def(E, "CreateParticleEffect", function(s, nombre, adj) ParticleEffectAttach(nombre, PATTACH_ABSORIGIN_FOLLOW or 1, s, tonumber(adj) or 0) return CreateParticleSystem and CreateParticleSystem(s, nombre, PATTACH_ABSORIGIN_FOLLOW or 1, 0) end)
  for _, k in ipairs({ "StopAndDestroyParticles", "StopParticleEmission", "StopParticlesNamed", "StopParticlesWithNameAndAttachment" }) do def(E, k, function(s) if s.StopParticles then s:StopParticles() end end) end
  def(E, "PhysicsInitStatic", function(s, solid) local ok = s:PhysicsInit(solid or SOLID_VPHYSICS) local f = fisica(s) if IsValid(f) then f:EnableMotion(false) end return ok end)
  local function caja_de(pts) local lo, hi = Vector(math.huge, math.huge, math.huge), Vector(-math.huge, -math.huge, -math.huge)
    for _, p in ipairs(pts) do p = p.pos or p lo.x, lo.y, lo.z = math.min(lo.x, p.x), math.min(lo.y, p.y), math.min(lo.z, p.z) hi.x, hi.y, hi.z = math.max(hi.x, p.x), math.max(hi.y, p.y), math.max(hi.z, p.z) end
    return lo, hi end
  def(E, "PhysicsInitConvex", function(s, pts) if not pts or #pts == 0 then return false end local a, b = caja_de(pts) return s:PhysicsInitBox(a, b) end)
  def(E, "PhysicsFromMesh", function(s, pts) return s:PhysicsInitConvex(pts) end)
  def(E, "PhysicsInitMultiConvex", function(s, lista) local todo = {} for _, l in ipairs(lista or {}) do for _, p in ipairs(l) do todo[#todo + 1] = p end end return s:PhysicsInitConvex(todo) end)
  def(E, "RestoreNetworkVars", function(s, t) for k, v in pairs(t or {}) do local f = s["Set" .. k] if f then f(s, v) end end end)
  def(E, "GetNetworkVars", function(s) local r = {} for k, v in pairs(s.__jx_nv or {}) do local f = s["Get" .. k] if f then r[k] = f(s) end end return r end)

  -- (las variables de red: los nombres viejos —Networked2— y los proxies, que se llaman al cambiar el valor)
  for _, tp in ipairs({ "Angle", "Bool", "Entity", "Float", "Int", "String", "Vector", "Var" }) do
    def(E, "GetNetworked2" .. tp, E["GetNW2" .. tp]) def(E, "SetNetworked2" .. tp, E["SetNW2" .. tp])
    for _, pre in ipairs({ "NW", "NW2" }) do
      local orig = E["Set" .. pre .. tp]
      if orig then rawset(E, "Set" .. pre .. tp, function(s, k, v, ...)
        local px = s.__jx_proxy and s.__jx_proxy[pre] and s.__jx_proxy[pre][k]
        local tb = s.__jx_nwt or {} s.__jx_nwt = tb
        local old = tb[k]; tb[k] = v
        if px and old ~= v then pcall(px, s, k, old, v) end
        return orig(s, k, v, ...)
      end) end
    end
  end
  local function proxy(pre) return function(s, k, f) s.__jx_proxy = s.__jx_proxy or {} s.__jx_proxy[pre] = s.__jx_proxy[pre] or {} s.__jx_proxy[pre][k] = f end end
  local function proxy_de(pre) return function(s, k) return s.__jx_proxy and s.__jx_proxy[pre] and s.__jx_proxy[pre][k] end end
  def(E, "SetNWVarProxy", proxy("NW")) def(E, "SetNetworkedVarProxy", proxy("NW")) def(E, "SetNW2VarProxy", proxy("NW2")) def(E, "SetNetworked2VarProxy", proxy("NW2"))
  def(E, "GetNWVarProxy", proxy_de("NW")) def(E, "GetNetworkedVarProxy", proxy_de("NW")) def(E, "GetNW2VarProxy", proxy_de("NW2")) def(E, "GetNetworked2VarProxy", proxy_de("NW2"))
  def(E, "GetNWVarTable", function(s) local r = {} for k, v in pairs(s.__jx_nwt or {}) do r[k] = v end return r end)
  def(E, "GetNW2VarTable", function(s) local r = {} for k, v in pairs(s.__jx_nwt or {}) do r[k] = { value = v, type = TypeID(v) } end return r end)
  def(E, "GetNetworkedVarTable", E.GetNWVarTable) def(E, "GetNetworked2VarTable", E.GetNW2VarTable)

  -- ---- Player ----
  if P then
    for k, d in pairs({ AvoidPlayers = true, CanWalk = true, CanZoom = true, ClassID = 0, DuckSpeed = 0.3, UnDuckSpeed = 0.2, FlashlightColor = Vector(1, 1, 1), LadderClimbSpeed = 200,
      MaxArmor = 100, NoCollideWithTeammates = false, SlowWalkSpeed = 100, SuitPower = 100, VoiceVolumeScale = 1, AllowFullRotation = false, HoveredWidget = NULL, PressedWidget = NULL,
      DrivingEntity = NULL, DrivingMode = 0 }) do
      def(P, "Get" .. k, dato("p_" .. k, d)) forzar(P, "Set" .. k, poner("p_" .. k))
    end
    def(P, "IsDrivingEntity", function(s, e) local d = s:GetDrivingEntity() if e then return d == e end return IsValid(d) end)
    def(P, "SetDrivingEntity", function(s, e, modo) s.__jx_p_DrivingEntity = e or NULL s.__jx_p_DrivingMode = modo or 0 end)
    def(P, "GetEntityInUse", function() return NULL end) def(P, "GetUseEntity", function() return NULL end)
    def(P, "GetFriendStatus", function() return "none" end)
    def(P, "GetPlayerInfo", function(s) return { friendid = 0, friendname = "", guid = s:SteamID(), name = s:Nick(), customfiles = {}, userid = s:UserID(), ishltv = false, isbot = false, filesdownloaded = 0 } end)
    def(P, "GetTimeoutSeconds", function() return 0 end) def(P, "IsTimingOut", function() return false end) def(P, "PacketLoss", function() return 0 end)
    def(P, "GetPreferredCarryAngles", function() return nil end)
    def(P, "GetPreviousWeapon", function(s) return s.__jx_armaant or NULL end)
    def(P, "GetTool", function(s, modo)
      local w = s:GetWeapon("gmod_tool") or s:GetActiveWeapon()
      modo = modo or (GetConVarString and GetConVarString("gmod_toolmode")) or ""
      if IsValid(w) and w.GetToolObject then return w:GetToolObject(modo) end
      s.__jx_tools = s.__jx_tools or {}
      if not s.__jx_tools[modo] and __RB_Tools and __RB_Tools[modo] then s.__jx_tools[modo] = __RB_ToolNuevo(__RB_Tools[modo], modo) end
      return s.__jx_tools[modo]
    end)
    def(P, "GetAmmo", function(s) local r = {} for i = 1, 32 do local n = game.GetAmmoName and game.GetAmmoName(i) if not n then break end local c = s:GetAmmoCount(n) if c > 0 then r[i] = c end end return r end)
    def(P, "RemoveAllAmmo", function(s) for i = 1, 32 do local n = game.GetAmmoName and game.GetAmmoName(i) if not n then break end s:SetAmmo(0, n) end end)
    def(P, "RemoveAllItems", function(s) s:StripWeapons() s:RemoveAllAmmo() end)
    def(P, "DropNamedWeapon", function(s, c) local w = s:GetWeapon(c) if IsValid(w) then s:DropWeapon(w) end end)
    def(P, "DropWeapon", function(s, w, dst, vel)
      w = w or s:GetActiveWeapon() if not IsValid(w) then return end
      local c = w:GetClass() s:StripWeapon(c)
      local e = ents.Create(c) if not IsValid(e) then return end
      e:SetPos(s:EyePos() + s:GetAimVector() * 30) e:SetAngles(s:EyeAngles()) e:Spawn()
      local f = e:GetPhysicsObject() if IsValid(f) then f:SetVelocity(vel or s:GetAimVector() * 200) end
    end)
    def(P, "PickupWeapon", function(s, w, solo_mun) if not IsValid(w) then return false end if not solo_mun then s:Give(w:GetClass()) end w:Remove() return true end)
    def(P, "ShouldDropWeapon", poner("p_soltar")) def(P, "SwitchToDefaultWeapon", function(s) local l = s:GetWeapons() if l[1] then s:SelectWeapon(l[1]:GetClass()) end end)
    def(P, "EquipSuit", function(s) s.__jx_p_traje = true end) def(P, "RemoveSuit", function(s) s.__jx_p_traje = false end)
    def(P, "IsSuitEquipped", function(s) return s.__jx_p_traje ~= false end)
    def(P, "AddFrozenPhysicsObject", function(s, e, f) s.__jx_congelados = s.__jx_congelados or {} s.__jx_congelados[#s.__jx_congelados + 1] = { e, f } end)
    local function descongelar(s) local n = 0 for _, x in ipairs(s.__jx_congelados or {}) do if IsValid(x[2]) then x[2]:EnableMotion(true) x[2]:Wake() n = n + 1 end end s.__jx_congelados = {} return n end
    def(P, "UnfreezePhysicsObjects", descongelar) def(P, "PhysgunUnfreeze", descongelar)
    for _, k in ipairs({ "AddPlayerOption", "AllowImmediateDecalPainting", "AnimRestartMainSequence", "AnimSetGestureSequence", "DebugInfo", "DetonateTripmines",
      "ExitLadder", "SendHint", "SuppressHint", "ShowProfile", "SimulateGravGunDrop", "SimulateGravGunPickup", "SprayDecal", "StopZooming", "SetSuppressPickupNotices",
      "SetCurrentViewOffset", "SetLastHitGroup", "SetActivity" }) do def(P, k, nada) end
    def(P, "AddVCDSequenceToGestureSlot", function(s, slot, seq, ciclo, autokill) local i = s:AddGestureSequence(seq, autokill) s:SetLayerCycle(i, ciclo or 0) end)
    def(P, "DisableWorldClicking", poner("p_sinclic")) def(P, "IsWorldClickingDisabled", dato("p_sinclic", false)) def(P, "IsWorldClicking", function() return false end)
    for _, k in ipairs({ "DoAnimationEvent", "DoAttackEvent", "DoCustomAnimEvent", "DoReloadEvent", "DoSecondaryAttack" }) do
      def(P, k, function(s, ev, data) hook.Run("DoAnimationEvent", s, ev or (k == "DoAttackEvent" and PLAYERANIMEVENT_ATTACK_PRIMARY) or (k == "DoReloadEvent" and PLAYERANIMEVENT_RELOAD) or 0, data or 0) end)
    end
    def(P, "Kick", function(s, motivo) print((s:Nick() or "?") .. " fue expulsado: " .. tostring(motivo or "")) end)
    def(P, "Ban", function(s, min, kick) if kick then s:Kick("Ban") end end)
    def(P, "CreateRagdoll", function(s) local r = ents.Create("prop_ragdoll") if not IsValid(r) then return end r:SetModel(s:GetModel()) r:SetPos(s:GetPos()) r:SetAngles(Angle(0, s:EyeAngles().y, 0)) r:Spawn() s.__jx_rag = r end)
    def(P, "GetRagdollEntity", function(s) return s.__jx_rag or NULL end)
    def(P, "IsVoiceAudible", function() return false end) def(P, "IsWalking", function(s) return s:KeyDown(IN_WALK) end)
    for _, k in ipairs({ "SprintEnable", "SprintDisable", "StartSprinting", "StopSprinting", "StartWalking", "StopWalking" }) do def(P, k, function(s) s["__jx_p_" .. k] = CurTime() end) end
    def(P, "LocalEyeAngles", function(s) return s:EyeAngles() end)
    def(P, "MotionSensorPos", function() return Vector(0, 0, 0) end)
    def(P, "OwnerSteamID64", function(s) return s:SteamID64() end)
    def(P, "RunConsoleCommand", function(s, ...) RunConsoleCommand(...) end)
    def(P, "PlayStepSound", function(s, vol) s:EmitSound("Default.StepLeft", 75, 100, vol or 1) end)
    def(P, "ResetHull", function(s) if s.SetHull then s:SetHull(Vector(-16, -16, 0), Vector(16, 16, 72)) end if s.SetHullDuck then s:SetHullDuck(Vector(-16, -16, 0), Vector(16, 16, 36)) end end)
    def(P, "Say", function(s, txt, eq) local r = hook.Run("PlayerSay", s, txt, eq or false) if r ~= "" then local t = r or txt if chat and chat.AddText then chat.AddText(team.GetColor and team.GetColor(s:Team()) or Color(255, 255, 255), s:Nick(), Color(255, 255, 255), ": " .. t) end end end)
    def(P, "SetHands", poner("p_manos"))
    def(P, "SetMuted", poner("p_muteado")) def(P, "IsMuted", dato("p_muteado", false))
    def(P, "SetObserverMode", poner("p_obs")) forzar(P, "GetObserverMode", function(s) return s.__jx_p_obs or 0 end)
    def(P, "SpectateEntity", poner("p_obsent")) forzar(P, "GetObserverTarget", function(s) return s.__jx_p_obsent or NULL end)
    local sg = P.GetUserGroup
    def(P, "SetUserGroup", poner("p_grupo"))
    forzar(P, "GetUserGroup", function(s) return s.__jx_p_grupo or (sg and sg(s)) or "superadmin" end)
    def(P, "TraceHullAttack", function(s, a, b, mn, mx, dmg, tipo, fuerza, todos)
      local tr = util.TraceHull({ start = a, endpos = b, mins = mn, maxs = mx, filter = s })
      if IsValid(tr.Entity) then local d = DamageInfo() d:SetDamage(dmg or 0) d:SetDamageType(tipo or DMG_CLUB) d:SetAttacker(s) d:SetInflictor(s) d:SetDamageForce((b - a):GetNormalized() * (fuerza or 0)) tr.Entity:TakeDamageInfo(d) end
      return tr.Entity
    end)
    def(P, "TranslateWeaponActivity", function(s, a) return a end)
    def(P, "UniqueIDTable", function(s, k) s.__jx_uid = s.__jx_uid or {} s.__jx_uid[k] = s.__jx_uid[k] or {} return s.__jx_uid[k] end)
  end

  -- ---- PhysObj ----
  if PH then
    -- (un PhysObj es un userdata: lo suyo se guarda en la tabla de su entidad)
    local function pd(s) local e = s.GetEntity and s:GetEntity() if not IsValid(e) then return {} end local t = e.__jx_fis if not t then t = {} e.__jx_fis = t end return t end
    def(PH, "AddGameFlag", function(s, f) pd(s).gf = bit.bor(pd(s).gf or 0, f) end) def(PH, "ClearGameFlag", function(s, f) pd(s).gf = bit.band(pd(s).gf or 0, bit.bnot(f)) end)
    def(PH, "HasGameFlag", function(s, f) return bit.band(pd(s).gf or 0, f) ~= 0 end)
    def(PH, "GetContents", function(s) return pd(s).cont or CONTENTS_SOLID or 1 end) def(PH, "SetContents", function(s, c) pd(s).cont = c end)
    def(PH, "GetBuoyancyRatio", function(s) return pd(s).flota or 0 end)
    if not rawget(PH, "SetBuoyancyRatio") then rawset(PH, "SetBuoyancyRatio", function(s, r) pd(s).flota = r end) end
    def(PH, "GetDamping", function(s) return pd(s).amortl or 0, pd(s).amorta or 0 end)
    def(PH, "GetRotDamping", function(s) return pd(s).amorta or 0 end) def(PH, "GetSpeedDamping", function(s) return pd(s).amortl or 0 end)
    def(PH, "GetEnergy", function(s) local v = s:GetVelocity():Length() return 0.5 * s:GetMass() * v * v end)
    def(PH, "GetStress", function() return 0, 0 end) def(PH, "GetFrictionSnapshot", function() return {} end)
    def(PH, "GetIndex", function() return 0 end)
    def(PH, "GetInvMass", function(s) local m = s:GetMass() return m > 0 and 1 / m or 0 end)
    def(PH, "GetInvInertia", function(s) local i = s:GetInertia() return Vector(i.x > 0 and 1 / i.x or 0, i.y > 0 and 1 / i.y or 0, i.z > 0 and 1 / i.z or 0) end)
    def(PH, "GetMesh", function() return {} end) def(PH, "GetMeshConvexes", function() return {} end)
    def(PH, "GetAABB", function(s) local e = s:GetEntity() if IsValid(e) then return e:OBBMins(), e:OBBMaxs() end return Vector(-1, -1, -1), Vector(1, 1, 1) end)
    def(PH, "GetSurfaceArea", function(s) local a, b = s:GetAABB() local d = b - a return 2 * (d.x * d.y + d.y * d.z + d.x * d.z) end)
    def(PH, "GetPositionMatrix", function(s) return matriz(s:GetPos(), s:GetAngles()) end)
    def(PH, "GetShadowPos", function(s) return s:GetPos() end) def(PH, "GetShadowAngles", function(s) return s:GetAngles() end)
    def(PH, "LocalToWorldVector", function(s, v) return s:LocalToWorld(v) - s:GetPos() end)
    def(PH, "WorldToLocalVector", function(s, v) return s:WorldToLocal(s:GetPos() + v) end)
    def(PH, "GetVelocityAtPoint", function(s, p) local w = s:LocalToWorldVector(s:GetAngleVelocity() * (math.pi / 180)) return s:GetVelocity() + w:Cross(p - s:LocalToWorld(s:GetMassCenter())) end)
    def(PH, "CalculateForceOffset", function(s, imp, p) local r = p - s:LocalToWorld(s:GetMassCenter()) return imp, s:WorldToLocalVector(r:Cross(imp)) end)
    def(PH, "CalculateVelocityOffset", function(s, imp, p) local m = s:GetMass() local lin, ang = s:CalculateForceOffset(imp, p) local i = s:GetInvInertia() return lin / math.max(m, 0.001), Vector(ang.x * i.x, ang.y * i.y, ang.z * i.z) * (180 / math.pi) end)
    def(PH, "IsCollisionEnabled", function(s) return pd(s).sinchoque ~= true end)
    def(PH, "IsDragEnabled", function() return true end) def(PH, "IsPenetrating", function() return false end)
    def(PH, "SetAngleDragCoefficient", nada)
    def(PH, "RotateAroundAxis", function(s, eje, gr) local a = s:GetAngles() a:RotateAroundAxis(eje, gr) s:SetAngles(a) return a end)
    def(PH, "SetAngleVelocity", function(s, v) s:AddAngleVelocity(v - s:GetAngleVelocity()) end)
    def(PH, "SetAngleVelocityInstantaneous", function(s, v) s:AddAngleVelocity(v - s:GetAngleVelocity()) end)
    def(PH, "AlignAngles", function(s, de, a) local m1, m2, m3 = Matrix(), Matrix(), Matrix() m1:SetAngles(a) m2:SetAngles(de) m3:SetAngles(s:GetAngles()) return (m1 * m2:GetInverseTR() * m3):GetAngles() end)
  end

  -- ---- Vehicle ----
  if V then
    for k, d in pairs({ CameraDistance = 0, Throttle = 0, Steering = 0, SteeringDegrees = 0, Boost = 0, MaxThrottle = 1, MaxReverseThrottle = -1, HasBrakePedalJX = true }) do def(V, "Get" .. k, dato("v_" .. k, d)) def(V, "Set" .. k, poner("v_" .. k)) end
    def(V, "HasBrakePedal", function(s) return s.__jx_v_HasBrakePedalJX ~= false end) def(V, "SetHasBrakePedal", poner("v_HasBrakePedalJX"))
    def(V, "IsEngineEnabled", function(s) return s.__jx_v_motor ~= false end) def(V, "EnableEngine", function(s, b) s.__jx_v_motor = b end)
    def(V, "IsEngineStarted", function(s) return s.__jx_v_arranco ~= false end) def(V, "StartEngine", function(s, b) s.__jx_v_arranco = b end)
    def(V, "SetHandbrake", poner("v_freno")) def(V, "ReleaseHandbrake", function(s) s.__jx_v_freno = false end)
    def(V, "GetHLSpeed", function(s) return s:GetVelocity():Length() end) def(V, "GetSpeed", function(s) return s:GetVelocity():Length() * 0.0568 end)
    def(V, "GetMaxSpeed", function() return 1000 end) def(V, "GetRPM", function(s) return math.min(s:GetVelocity():Length() * 6, 6000) end)
    def(V, "HasBoost", function() return true end) def(V, "IsBoosting", function(s) return (s.__jx_v_Boost or 0) > 0 end) def(V, "BoostTimeLeft", function() return 0 end)
    def(V, "GetAmmo", function() return -1, -1, -1 end)
    def(V, "GetWheelCount", function() return 4 end) def(V, "GetWheel", function() return NULL end)
    def(V, "GetWheelContactPoint", function(s, i) return s:GetPos(), 0, false end)
    def(V, "GetWheelBaseHeight", function() return 0 end) def(V, "GetWheelTotalHeight", function() return 0 end)
    def(V, "SetWheelFriction", nada) def(V, "SetSpringLength", nada) def(V, "SetVehicleEntryAnim", nada) def(V, "SetVehicleClass", poner("v_clase"))
    def(V, "GetVehicleParams", function(s) return s.__jx_v_params or { engine = {}, steering = {}, axles = {}, wheelsPerAxle = 2 } end) def(V, "SetVehicleParams", poner("v_params"))
    def(V, "GetOperatingParams", function(s) return { RPM = s:GetRPM(), gear = 1, isTorqueBoosting = false, speed = s:GetHLSpeed(), steeringAngle = s:GetSteering(), wheelsInContact = 4, wheelsNotInContact = 0 } end)
    def(V, "GetVehicleViewPosition", function(s, rol) return s:GetPos() + s:GetUp() * 64, s:GetAngles(), 90 end)
    def(V, "GetPassengerSeatPoint", function(s, rol) return s:GetPos() + s:GetUp() * 24, s:GetAngles() end)
    def(V, "CheckExitPoint", function(s, yaw, d) local a = s:GetAngles() a:RotateAroundAxis(a:Up(), yaw or 90) return s:GetPos() + a:Forward() * (d or 64) end)
    def(V, "IsValidVehicle", function(s) return IsValid(s) end) def(V, "IsVehicleBodyInWater", function(s) return s:WaterLevel() > 0 end)
  end

  -- ---- Weapon ----
  if W then
    def(W, "AllowsAutoSwitchFrom", function(s) return s.AutoSwitchFrom ~= false end) def(W, "AllowsAutoSwitchTo", function(s) return s.AutoSwitchTo ~= false end)
    def(W, "GetDeploySpeed", function(s) return s.__jx_deploy or 1 end) def(W, "SetDeploySpeed", function(s, v) s.__jx_deploy = v end)
    def(W, "GetSlot", function(s) return s.Slot or 0 end) def(W, "GetSlotPos", function(s) return s.SlotPos or 0 end) def(W, "GetWeight", function(s) return s.Weight or 5 end)
    def(W, "SetActivity", poner("w_act"))
  end
end

-- ---------- los modos de juego: equipos, frags, muertes y espectador del jugador (gmod_modos.js, gmmApi) ----------
do
  local EQ = {}
  local amarillo = Color(255, 255, 100)
  local function poner(id, n, c, j) EQ[id] = { n = tostring(n), c = (type(c) == "table" and c.r) and c or amarillo, j = j ~= false, score = 0, spawns = nil, clases = nil } end
  poner(0, "Joining/Connecting", amarillo, false); poner(1001, "Unassigned", amarillo, false); poner(1002, "Spectator", amarillo, true)
  local yo = { eq = 1001, frags = 0, muertes = 0, obs = 0, obj = nil }
  local function num(x, d) return tonumber(x) or d end
  local function jugs() local p = LocalPlayer and LocalPlayer() if IsValid(p) then return { p } end return {} end
  function __JX_MiEquipo() return yo.eq end
  function __JX_EquiposElegibles()
    local r = {} for id, e in pairs(EQ) do if id > 0 and id < 1000 and e.j then r[#r + 1] = { id, e.n, e.c.r or 255, e.c.g or 255, e.c.b or 100 } end end
    table.sort(r, function(a, b) return a[1] < b[1] end) return r
  end
  team.SetUp = function(id, n, c, j) poner(num(id, 0), n, c, j) end
  team.GetName = function(id) local e = EQ[num(id, -1)] return e and e.n or "" end
  team.GetColor = function(id) local e = EQ[num(id, -1)] return e and e.c or amarillo end
  team.SetColor = function(id, c) local e = EQ[num(id, -1)] if e and type(c) == "table" then e.c = c end end
  team.Valid = function(id) return EQ[num(id, -1)] ~= nil end
  team.Joinable = function(id) local e = EQ[num(id, -1)] return e ~= nil and e.j end
  team.NumPlayers = function(id) return num(id, -1) == yo.eq and #jugs() or 0 end
  team.GetPlayers = function(id) if num(id, -1) == yo.eq then return jugs() end return {} end
  team.GetAllTeams = function() local t = {} for id, e in pairs(EQ) do t[id] = { Name = e.n, Color = e.c, Score = e.score, Joinable = e.j } end return t end
  team.GetScore = function(id) local e = EQ[num(id, -1)] return e and e.score or 0 end
  team.SetScore = function(id, s) local e = EQ[num(id, -1)] if e then e.score = num(s, 0) end end
  team.AddScore = function(id, s) local e = EQ[num(id, -1)] if e then e.score = e.score + num(s, 0) end end
  team.TotalFrags = function(id) return num(id, -1) == yo.eq and yo.frags or 0 end
  team.TotalDeaths = function(id) return num(id, -1) == yo.eq and yo.muertes or 0 end
  team.BestAutoJoinTeam = function()
    local mejor, nm = 1001, math.huge
    for id, e in SortedPairs(EQ) do if e.j and id > 0 and id < 1000 then local k = (id == yo.eq) and 1 or 0 if k < nm then nm = k mejor = id end end end
    return mejor
  end
  team.SetSpawnPoint = function(id, s) local e = EQ[num(id, -1)] if e then e.spawns = s end end
  team.GetSpawnPoint = function(id) local e = EQ[num(id, -1)] return e and e.spawns or {} end
  team.GetSpawnPoints = function(id) return {} end
  team.SetClass = function(id, c) local e = EQ[num(id, -1)] if e then e.clases = type(c) == "table" and c or { c } end end
  team.GetClass = function(id) local e = EQ[num(id, -1)] return e and e.clases or nil end
  -- el jugador (uno: el de este celular)
  local P = FindMetaTable("Player")
  P.Team = function(s) return yo.eq end
  P.SetTeam = function(s, t) yo.eq = num(t, 1001) end
  P.Frags = function() return yo.frags end
  P.Deaths = function() return yo.muertes end
  P.AddFrags = function(s, n) yo.frags = yo.frags + num(n, 0) end
  P.AddDeaths = function(s, n) yo.muertes = yo.muertes + num(n, 0) end
  P.SetFrags = function(s, n) yo.frags = num(n, 0) end
  P.SetDeaths = function(s, n) yo.muertes = num(n, 0) end
  P.Spawn = function(s) __jx_reaparecer() end
  P.KillSilent = function(s) __jx_matar_callado() end
  P.Spectate = function(s, m) yo.obs = num(m, 0) if yo.obs == (OBS_MODE_ROAMING or 6) then __jx_espectador(true) end end
  P.UnSpectate = function(s) yo.obs = 0 yo.obj = nil __jx_espectador(false) end
  P.SetObserverMode = function(s, m) yo.obs = num(m, 0) end
  P.GetObserverMode = function() return yo.obs end
  P.SpectateEntity = function(s, e) yo.obj = e end
  P.GetObserverTarget = function() return yo.obj or NULL end
  P.StripWeapons = function(s) __jx_quitar_armas() end
  P.SendLua = function(s, str) BroadcastLua(tostring(str)) end
  -- (las muertes y los frags del jugador cuentan solos, como en GMod)
  hook.Add("PlayerDeath", "__jx_muertes", function(v, i, a) if v == LocalPlayer() then yo.muertes = yo.muertes + 1 end end)
  -- baseclass.Get("gamemode_x") (DEFINE_BASECLASS en los modos): la tabla del modo cargado de este lado
  if baseclass and baseclass.Get then
    local get0 = baseclass.Get
    baseclass.Get = function(n) if type(n) == "string" and string.sub(n, 1, 9) == "gamemode_" then local t = __jx_modo_tabla(n) if t then return t end end return get0(n) end
  end
  -- gmmPedirEquipo: el modo decide (AutoTeam o PlayerRequestTeam); sin eso, se pone y listo
  function __JX_PedirEquipo(id)
    local G = GAMEMODE or GM local p = LocalPlayer()
    if id == nil then
      if G and G.AutoTeam then G:AutoTeam(p) return end
      id = team.BestAutoJoinTeam()
    end
    if G and G.PlayerRequestTeam then G:PlayerRequestTeam(p, id) else yo.eq = id end
  end
end

-- ---------- properties (el menú del clic derecho sobre una entidad): la lista de propiedades y Add ----------
do
  rawset(properties, "List", rawget(properties, "List") or {})
  rawset(properties, "Add", function(n, t) if type(t) ~= "table" then return end t.InternalName = n properties.List[n] = t end)
  rawset(properties, "GetHovered", function() return nil end)
  rawset(properties, "OnScreenClick", function() return false end)
  rawset(properties, "OpenEntityMenu", function() end)
  rawset(properties, "CanBeTargeted", function(e, p) return IsValid(e) and not e:IsPlayer() end)
end

-- ---- HTTP de verdad (http.Fetch, http.Post, HTTP) y los canales de audio (sound.PlayFile, sound.PlayURL): rt.rs ----
JX_HTTP = JX_HTTP or {}
function jx_http_llego(id, ok, cod, cuerpo) local f = JX_HTTP[id] JX_HTTP[id] = nil if f then f(ok, cod, cuerpo) end end
local function jx_http(url, post, cb) local id = jx_http_pedir(url, post) if not id then cb(false, 0, "sin red") return false end JX_HTTP[id] = cb return true end
local function jx_cuerpo_post(p) if type(p) ~= "table" then return p end local t = {} for k, v in pairs(p) do t[#t + 1] = tostring(k) .. "=" .. tostring(v) end return table.concat(t, "&") end
function HTTP(t)
  if not t or not t.url then return false end
  local post = (t.method and string.upper(t.method) ~= "GET") and (t.body or jx_cuerpo_post(t.parameters) or "") or nil
  return jx_http(t.url, post, function(ok, cod, cuerpo) if ok then if t.success then t.success(cod, cuerpo, {}) end elseif t.failed then t.failed(cuerpo) end end)
end
http.Fetch = function(url, ok, mal) return jx_http(url, nil, function(si, cod, cuerpo) if si then if ok then ok(cuerpo, #cuerpo, {}, cod) end elseif mal then mal(cuerpo) end end) end
http.Post = function(url, p, ok, mal) return jx_http(url, jx_cuerpo_post(p) or "", function(si, cod, cuerpo) if si then if ok then ok(cuerpo, #cuerpo, {}, cod) end elseif mal then mal(cuerpo) end end) end
local CANAL = {} CANAL.__index = CANAL
local jx_canales = 0
local function jx_canal(ruta, url) jx_canales = jx_canales + 1 return setmetatable({ id = 900000 + jx_canales, ruta = ruta, nombre = url or ruta, url = url, vol = 1, bucle = false, estado = 0, rate = 1 }, CANAL) end
function CANAL:Play() self.estado = 1 self.t0 = self.t0 or CurTime() jx_audio(self.id, self.ruta, true, self.vol) end
function CANAL:Pause() self.estado = 2 jx_audio(self.id, self.ruta, false, self.vol) end
function CANAL:Stop() self.estado = 0 self.t0 = nil jx_audio(self.id, self.ruta, false, self.vol) end
function CANAL:SetVolume(v) self.vol = tonumber(v) or 1 if self.estado == 1 then jx_audio(self.id, self.ruta, true, self.vol) end end
function CANAL:GetVolume() return self.vol end
function CANAL:EnableLooping(b) self.bucle = b and true or false end
function CANAL:IsLooping() return self.bucle end
function CANAL:GetState() return self.estado end
function CANAL:IsValid() return true end
function CANAL:IsOnline() return self.url ~= nil end
function CANAL:IsBlockStreamed() return false end
function CANAL:GetFileName() return self.nombre end
function CANAL:SetPos(p) self.pos = p end function CANAL:GetPos() return self.pos or Vector(0, 0, 0) end
function CANAL:SetTime() end function CANAL:GetTime() return self.t0 and math.max(0, CurTime() - self.t0) or 0 end
function CANAL:GetLength() return -1 end
function CANAL:Set3DEnabled(b) self.d3 = b end function CANAL:Is3D() return self.d3 and true or false end
function CANAL:Set3DFadeDistance() end function CANAL:Get3DFadeDistance() return 200, 1000000000 end
function CANAL:SetPlaybackRate(r) self.rate = r end function CANAL:GetPlaybackRate() return self.rate end
function CANAL:FFT(t) for i = 1, 256 do t[i] = (self.estado == 1) and (math.random() * 0.1) or 0 end return 256 end
function CANAL:GetLevel() if self.estado == 1 then local v = 0.2 + math.random() * 0.2 return v, v end return 0, 0 end
function CANAL:GetSamplingRate() return 44100 end function CANAL:GetBitsPerSample() return 16 end function CANAL:GetAverageBitRate() return 128 end
function CANAL:GetTagsID3() return {} end function CANAL:GetTagsMeta() return "" end function CANAL:GetTagsOGG() return {} end function CANAL:GetTagsHTTP() return {} end
function CANAL:SetBuffered() end function CANAL:IsBuffered() return false end function CANAL:SetPan() end function CANAL:GetPan() return 0 end
local function jx_avisar(c, flags, cb) if not string.find(string.lower(flags or ""), "noplay", 1, true) then c:Play() end if cb then timer.Simple(0, function() cb(c, 0, "") end) end end
sound.PlayFile = function(ruta, flags, cb)
  ruta = string.lower(tostring(ruta or "")):gsub("\\", "/")
  if not file.Exists(ruta, "GAME") and not file.Exists("sound/" .. ruta, "GAME") then if cb then timer.Simple(0, function() cb(nil, 2, "BASS_ERROR_FILEOPEN") end) end return end
  jx_avisar(jx_canal(ruta), flags, cb)
end
sound.PlayURL = function(url, flags, cb)
  url = tostring(url or "")
  local ext = string.match(string.lower(url), "%.(%w+)$") or string.match(string.lower(url), "%.(%w+)%?") or "mp3"
  if ext ~= "ogg" and ext ~= "wav" then ext = "mp3" end
  local ruta = "sound/__url/" .. util.CRC(url) .. "." .. ext
  local ok = jx_http(url, nil, function(si, cod, cuerpo)
    if not si or (cod or 0) >= 400 or #cuerpo < 64 then if cb then cb(nil, 2, "BASS_ERROR_FILEOPEN") end return end
    jx_audio_bytes(ruta, cuerpo) jx_avisar(jx_canal(ruta, url), flags, cb)
  end)
  if not ok and cb then timer.Simple(0, function() cb(nil, 2, "BASS_ERROR_FILEOPEN") end) end
end
