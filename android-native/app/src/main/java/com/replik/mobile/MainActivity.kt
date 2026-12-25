package com.replik.mobile

import android.content.Context
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.LocalDate
import java.time.ZoneId

private val Bg = Color(0xFF191919)
private val SurfaceDark = Color(0xFF232321)
private val SurfaceLift = Color(0xFF2A2A28)
private val Accent = Color(0xFFD97757)
private val PrimaryText = Color(0xFFECEAE4)
private val SecondaryText = Color(0xFFB5B3AC)
private val MutedText = Color(0xFF8A8880)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = android.graphics.Color.rgb(25, 25, 25)
        window.navigationBarColor = android.graphics.Color.rgb(25, 25, 25)
        window.decorView.systemUiVisibility = 0
        setContent { ReplikApp(this) }
    }
}

private enum class Route { Welcome, Auth, Verify, Chat }
private data class ChatMessage(val fromUser: Boolean, val text: String)

@Composable
private fun ReplikApp(context: Context) {
    val scope = rememberCoroutineScope()
    val prefs = remember { context.getSharedPreferences("replik_native", Context.MODE_PRIVATE) }
    var route by remember { mutableStateOf(Route.Welcome) }
    var registerMode by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var status by remember { mutableStateOf("") }
    var isError by remember { mutableStateOf(false) }
    var loginId by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var fullName by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var otp by remember { mutableStateOf("") }
    var pendingPassword by remember { mutableStateOf("") }
    var token by remember { mutableStateOf(prefs.getString("token", null).orEmpty()) }
    var draft by remember { mutableStateOf("") }
    var conversationId by remember { mutableStateOf<String?>(null) }
    var selectedModel by remember { mutableStateOf("Gemini 3.8 Flash") }
    var selectedModelId by remember { mutableStateOf("gemini-3.8-flash") }
    var selectedProvider by remember { mutableStateOf("gemini") }
    val messages = remember { mutableStateListOf<ChatMessage>() }

    fun setStatus(message: String, error: Boolean = false) {
        status = message
        isError = error
    }
    fun saveToken(value: String) {
        token = value
        prefs.edit().putString("token", value).apply()
    }

    BackHandler(enabled = route != Route.Welcome) {
        when (route) {
            Route.Chat -> route = Route.Welcome
            Route.Verify -> route = Route.Auth
            Route.Auth -> route = Route.Welcome
            else -> route = Route.Welcome
        }
        status = ""
    }

    MaterialTheme(
        colorScheme = darkColorScheme(
            background = Bg, surface = SurfaceDark, primary = Accent,
            onPrimary = Color(0xFF171411), onBackground = PrimaryText,
            onSurface = PrimaryText, secondary = SecondaryText
        )
    ) {
        Box(Modifier.fillMaxSize().background(Bg)) {
            when (route) {
                Route.Welcome -> WelcomeScreen(
                    onEnter = {
                        status = ""
                        route = if (token.isNotBlank()) Route.Chat else Route.Auth
                    }
                )
                Route.Auth -> AuthScreen(
                    registerMode = registerMode,
                    fullName = fullName, onFullName = { fullName = it },
                    loginId = loginId, onLoginId = { loginId = it },
                    email = email, onEmail = { email = it },
                    password = password, onPassword = { password = it },
                    busy = busy, status = status, isError = isError,
                    onToggleMode = {
                        registerMode = !registerMode
                        status = ""
                    },
                    onSubmit = {
                        if (busy) return@AuthScreen
                        scope.launch {
                            busy = true
                            setStatus(if (registerMode) "در حال ارسال کد تأیید…" else "در حال ورود…")
                            try {
                                if (registerMode) {
                                    if (fullName.trim().length < 2 || !email.contains("@") || password.length < 6) {
                                        throw IllegalArgumentException("نام، ایمیل معتبر و رمز حداقل ۶ کاراکتری را وارد کن.")
                                    }
                                    NativeApi.post(
                                        NativeApi.AuthRoot + "/auth/register/send-code",
                                        JSONObject().put("name", fullName.trim())
                                            .put("email", email.trim().lowercase())
                                            .put("pass", password).put("channel", "email")
                                    )
                                    pendingPassword = password
                                    route = Route.Verify
                                    setStatus("کد تأیید به ایمیلت ارسال شد.")
                                } else {
                                    if (loginId.isBlank() || password.isBlank()) {
                                        throw IllegalArgumentException("ایمیل یا نام کاربری و رمز عبور را وارد کن.")
                                    }
                                    val result = NativeApi.post(
                                        NativeApi.ApiRoot + "/auth/login",
                                        JSONObject().put("type", "id").put("user", loginId.trim())
                                            .put("pass", password).put("remember", true)
                                    )
                                    val received = result.optString("token")
                                    if (received.isBlank()) throw IllegalStateException("توکن ورود از سرور دریافت نشد.")
                                    saveToken(received)
                                    messages.clear()
                                    conversationId = null
                                    route = Route.Chat
                                    setStatus("")
                                }
                            } catch (e: Exception) {
                                setStatus(e.message ?: "ارتباط با سرور برقرار نشد.", true)
                            } finally { busy = false }
                        }
                    }
                )
                Route.Verify -> VerifyScreen(
                    email = email, code = otp, onCode = { otp = it },
                    busy = busy, status = status, isError = isError,
                    onVerify = {
                        if (busy) return@VerifyScreen
                        scope.launch {
                            busy = true
                            setStatus("در حال تأیید ایمیل…")
                            try {
                                val result = NativeApi.post(
                                    NativeApi.AuthRoot + "/auth/register/verify",
                                    JSONObject().put("email", email.trim().lowercase()).put("code", otp.trim())
                                )
                                val received = result.optString("token")
                                if (received.isBlank()) throw IllegalStateException("توکن ورود از سرور دریافت نشد.")
                                saveToken(received)
                                messages.clear()
                                route = Route.Chat
                                setStatus("")
                            } catch (e: Exception) {
                                setStatus(e.message ?: "تأیید کد انجام نشد.", true)
                            } finally { busy = false }
                        }
                    },
                    onBack = { route = Route.Auth; status = "" }
                )
                Route.Chat -> ChatScreen(
                    messages = messages,
                    draft = draft,
                    onDraft = { draft = it },
                    busy = busy,
                    modelName = selectedModel,
                    modelId = selectedModelId,
                    provider = selectedProvider,
                    onModelSelected = { name, id, provider -> selectedModel = name; selectedModelId = id; selectedProvider = provider },
                    onLogout = {
                        prefs.edit().remove("token").apply()
                        token = ""
                        messages.clear()
                        conversationId = null
                        route = Route.Welcome
                    },
                    onSend = {
                        val prompt = draft.trim()
                        if (prompt.isNotEmpty() && !busy) {
                            messages.add(ChatMessage(true, prompt))
                            draft = ""
                            scope.launch {
                                busy = true
                                try {
                                    var result = NativeApi.post(
                                        NativeApi.ApiRoot + "/ai/chat",
                                        JSONObject()
                                            .put("message", prompt)
                                            .put("persona", "buddy")
                                            .put("model", selectedProvider)
                                            .put("modelId", selectedModelId)
                                            .put("localDate", LocalDate.now().toString())
                                            .put("timeZone", ZoneId.systemDefault().id)
                                            .apply { conversationId?.let { put("conversationId", it) } },
                                        token
                                    )
                                    if (result.optString("jobId").isNotBlank()) {
                                        val jobId = result.optString("jobId")
                                        var jobFinished = false
                                        for (attempt in 0 until 190) {
                                            if (jobFinished) break
                                            delay(3000)
                                            val job = NativeApi.get(NativeApi.ApiRoot + "/ai/jobs/$jobId", token)
                                            if (job.optString("status") == "failed") {
                                                throw IllegalStateException(job.optString("error", "پردازش درخواست ناموفق بود."))
                                            }
                                            if (job.optString("status") == "completed" && job.has("result")) {
                                                result = job.optJSONObject("result") ?: JSONObject()
                                                jobFinished = true
                                            }
                                        }
                                        if (!jobFinished) throw IllegalStateException("زمان انتظار برای پاسخ به پایان رسید؛ دوباره تلاش کن.")
                                    }
                                    val reply = result.optString("reply")
                                    if (reply.isBlank()) throw IllegalStateException(result.optString("message", "پاسخ معتبری از سرور دریافت نشد."))
                                    conversationId = result.optString("conversationId").takeIf { it.isNotBlank() } ?: conversationId
                                    messages.add(ChatMessage(false, reply))
                                } catch (e: Exception) {
                                    messages.add(ChatMessage(false, e.message ?: "ارسال پیام ناموفق بود."))
                                } finally { busy = false }
                            }
                        }
                    }
                )
            }
        }
    }
}

@Composable
private fun WelcomeScreen(onEnter: () -> Unit) {
    val transition = rememberInfiniteTransition(label = "logo")
    val pulse by transition.animateFloat(
        initialValue = 0.96f, targetValue = 1.06f,
        animationSpec = infiniteRepeatable(tween(1900, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "pulse"
    )
    val glow by transition.animateFloat(
        initialValue = 0.22f, targetValue = 0.55f,
        animationSpec = infiniteRepeatable(tween(1900), RepeatMode.Reverse),
        label = "glow"
    )
    Box(Modifier.fillMaxSize().background(Bg).padding(horizontal = 28.dp)) {
        Column(
            modifier = Modifier.align(Alignment.Center).scale(pulse),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Box(
                Modifier.size(94.dp).background(Accent.copy(alpha = glow), CircleShape),
                contentAlignment = Alignment.Center
            ) {
                androidx.compose.foundation.Image(painter = painterResource(R.drawable.replik_mark), contentDescription = "REPLIK", modifier = Modifier.size(58.dp))
            }
            Spacer(Modifier.height(20.dp))
            Text("REPLIK", color = PrimaryText, fontSize = 29.sp, fontWeight = FontWeight.Bold, letterSpacing = 4.sp)
        }
        Button(
            onClick = onEnter,
            modifier = Modifier.align(Alignment.BottomCenter).fillMaxWidth().padding(bottom = 26.dp).height(54.dp),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Accent, contentColor = Color(0xFF171411))
        ) {
            Text("ورود", fontSize = 16.sp, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun AuthScreen(
    registerMode: Boolean,
    fullName: String, onFullName: (String) -> Unit,
    loginId: String, onLoginId: (String) -> Unit,
    email: String, onEmail: (String) -> Unit,
    password: String, onPassword: (String) -> Unit,
    busy: Boolean, status: String, isError: Boolean,
    onToggleMode: () -> Unit, onSubmit: () -> Unit
) {
    Column(
        Modifier.fillMaxSize().background(Bg).padding(horizontal = 26.dp, vertical = 24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        BrandHeader()
        Spacer(Modifier.height(28.dp))
        Text(if (registerMode) "ساخت حساب REPLIK" else "خوش آمدی", color = PrimaryText, fontSize = 23.sp, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(7.dp))
        Text(if (registerMode) "برای شروع، حساب خودت را بساز" else "برای ادامه وارد حساب خودت شو", color = SecondaryText, fontSize = 13.sp)
        Spacer(Modifier.height(25.dp))
        if (registerMode) {
            NativeField("نام و نام خانوادگی", fullName, onFullName)
            Spacer(Modifier.height(12.dp))
            NativeField("ایمیل", email, onEmail, keyboard = KeyboardType.Email)
        } else {
            NativeField("ایمیل یا نام کاربری", loginId, onLoginId)
        }
        Spacer(Modifier.height(12.dp))
        NativeField("رمز عبور", password, onPassword, password = true)
        Spacer(Modifier.height(18.dp))
        PrimaryAction(if (busy) "لطفاً صبر کن…" else if (registerMode) "ارسال کد تأیید" else "ورود به حساب", busy, onSubmit)
        if (status.isNotBlank()) StatusText(status, isError)
        Spacer(Modifier.height(16.dp))
        TextButton(onClick = onToggleMode, enabled = !busy) {
            Text(if (registerMode) "حساب داری؟ ورود" else "حساب نداری؟ ثبت‌نام", color = Accent, fontWeight = FontWeight.SemiBold)
        }
    }
}

@Composable
private fun VerifyScreen(
    email: String, code: String, onCode: (String) -> Unit,
    busy: Boolean, status: String, isError: Boolean,
    onVerify: () -> Unit, onBack: () -> Unit
) {
    Column(
        Modifier.fillMaxSize().background(Bg).padding(horizontal = 26.dp, vertical = 24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        BrandHeader()
        Spacer(Modifier.height(28.dp))
        Text("تأیید ایمیل", color = PrimaryText, fontSize = 23.sp, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(8.dp))
        Text("کد شش‌رقمی ارسال‌شده به $email را وارد کن.", color = SecondaryText, fontSize = 13.sp, textAlign = TextAlign.Center)
        Spacer(Modifier.height(24.dp))
        NativeField("کد تأیید", code, onCode, keyboard = KeyboardType.Number)
        Spacer(Modifier.height(18.dp))
        PrimaryAction(if (busy) "در حال بررسی…" else "تأیید و ادامه", busy, onVerify)
        if (status.isNotBlank()) StatusText(status, isError)
        TextButton(onClick = onBack, enabled = !busy) { Text("بازگشت", color = SecondaryText) }
    }
}

@Composable
private fun ChatScreen(
    messages: List<ChatMessage>, draft: String, onDraft: (String) -> Unit,
    busy: Boolean, modelName: String, modelId: String, provider: String,
    onModelSelected: (String, String, String) -> Unit,
    onLogout: () -> Unit, onSend: () -> Unit
) {
    var drawerOpen by remember { mutableStateOf(false) }
    var modelSheetOpen by remember { mutableStateOf(false) }
    var attachSheetOpen by remember { mutableStateOf(false) }
    var expandedProvider by remember { mutableStateOf("gemini") }
    var coworkMode by remember { mutableStateOf(false) }

    val providers = listOf(
        NativeModelProvider("gemini", "Gemini", "Default", listOf(
            NativeModel("Gemini 3.8 Flash", "gemini-3.8-flash", "Balanced"),
            NativeModel("Gemini 3.5 Flash Lite", "gemini-3.5-flash-lite", "Fast")
        )),
        NativeModelProvider("coarena", "Coarena", "Multi-model", listOf(
            NativeModel("GPT-6 Luna", "gpt-6-luna", "Free"),
            NativeModel("Gemini 3.8", "gemini-3-8-flash", "Free"),
            NativeModel("DeepSeek v4.1", "deepseek-v4-1-flash-1017", "Free"),
            NativeModel("Sonnet 5.5", "claude-sonnet-5-5", "Pro"),
            NativeModel("Opus 5.5", "claude-opus-5-5", "Pro"),
            NativeModel("GPT-6 Astra", "gpt-6-astra", "Pro")
        )),
        NativeModelProvider("groq", "Groq", "Ultra-fast", listOf(
            NativeModel("GPT-OSS 120B", "openai/gpt-oss-120b", "120B"),
            NativeModel("GPT-OSS 20B", "openai/gpt-oss-20b", "20B")
        )),
        NativeModelProvider("openrouter", "OpenRouter", "Multi-provider", listOf(
            NativeModel("Nemotron 550B", "nvidia/nemotron-3-ultra-550b-a55b:free", "Free"),
            NativeModel("Gemma 4 31B", "google/gemma-4-31b-it:free", "Free"),
            NativeModel("OpenRouter Auto", "openrouter/free", "Auto")
        )),
        NativeModelProvider("cloudflare", "Cloudflare", "Workers AI", listOf(
            NativeModel("GLM 4.7 Flash", "@cf/zai-org/glm-4.7-flash", "Fast"),
            NativeModel("Llama 3.3 70B", "@cf/meta/llama-3.3-70b-instruct-fp8-fast", "70B")
        )),
        NativeModelProvider("huggingface", "Hugging Face", "Inference", listOf(
            NativeModel("Llama 3.3 70B", "meta-llama/Llama-3.3-70B-Instruct", "Instruct"),
            NativeModel("DeepSeek R1", "deepseek-ai/DeepSeek-R1", "Reasoning"),
            NativeModel("Qwen 2.5 72B", "Qwen/Qwen2.5-72B-Instruct", "72B")
        ))
    )

    Box(Modifier.fillMaxSize().background(Bg)) {
        Column(Modifier.fillMaxSize()) {
            Row(
                Modifier.fillMaxWidth().height(48.dp).background(Bg)
                    .border(width = 0.5.dp, color = Color.White.copy(alpha = 0.055f)),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(Modifier.weight(1f).padding(start = 9.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("☰", color = SecondaryText, fontSize = 21.sp,
                        modifier = Modifier.clickable { drawerOpen = true }.padding(horizontal = 8.dp, vertical = 5.dp))
                    Text("New chat", color = PrimaryText, fontSize = 13.sp, fontWeight = FontWeight.Medium,
                        maxLines = 1, modifier = Modifier.weight(1f))
                }
                Text("⋯", color = SecondaryText, fontSize = 23.sp,
                    modifier = Modifier.clickable { attachSheetOpen = true }.padding(horizontal = 14.dp, vertical = 4.dp))
            }

            Box(Modifier.weight(1f).fillMaxWidth()) {
                if (messages.isEmpty()) {
                    Column(
                        Modifier.fillMaxSize().padding(horizontal = 12.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center
                    ) {
                        Text("✳", color = Accent, fontSize = 37.sp, fontWeight = FontWeight.Light)
                        Spacer(Modifier.height(17.dp))
                        Text("Up late, amir?", color = PrimaryText, fontSize = 27.sp,
                            fontWeight = FontWeight.Medium, letterSpacing = (-0.8).sp)
                    }
                } else {
                    LazyColumn(
                        Modifier.fillMaxSize().padding(horizontal = 14.dp),
                        contentPadding = PaddingValues(top = 22.dp, bottom = 16.dp),
                        verticalArrangement = Arrangement.spacedBy(20.dp)
                    ) {
                        items(messages) { message ->
                            if (message.fromUser) {
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                                    Surface(
                                        color = Color(0xFF30302E),
                                        shape = RoundedCornerShape(topStart = 17.dp, topEnd = 17.dp, bottomStart = 17.dp, bottomEnd = 5.dp),
                                        modifier = Modifier.fillMaxWidth(0.88f)
                                    ) {
                                        Text(message.text, color = PrimaryText, fontSize = 14.sp,
                                            lineHeight = 23.sp, modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp))
                                    }
                                }
                            } else {
                                Column(Modifier.fillMaxWidth()) {
                                    Text("REPLIK", color = Accent, fontSize = 10.sp, fontWeight = FontWeight.Bold,
                                        letterSpacing = 1.2.sp, modifier = Modifier.padding(bottom = 6.dp))
                                    Text(message.text, color = PrimaryText, fontSize = 14.sp, lineHeight = 24.sp)
                                }
                            }
                        }
                        if (busy) item {
                            Text("REPLIK is thinking…", color = MutedText, fontSize = 12.sp,
                                modifier = Modifier.padding(vertical = 8.dp))
                        }
                    }
                }
            }

            Column(Modifier.fillMaxWidth().background(Bg).padding(start = 10.dp, end = 10.dp, top = 2.dp, bottom = 8.dp)) {
                Column(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp))
                        .background(Color(0xFF303030))
                        .border(1.dp, Color.White.copy(alpha = 0.075f), RoundedCornerShape(14.dp))
                        .padding(horizontal = 10.dp, vertical = 8.dp)
                ) {
                    BasicTextField(
                        value = draft, onValueChange = onDraft,
                        modifier = Modifier.fillMaxWidth().heightIn(min = 43.dp, max = 120.dp),
                        textStyle = androidx.compose.ui.text.TextStyle(color = PrimaryText, fontSize = 15.sp, lineHeight = 21.sp),
                        cursorBrush = androidx.compose.ui.graphics.SolidColor(Accent),
                        maxLines = 5,
                        decorationBox = { inner ->
                            Box {
                                if (draft.isEmpty()) Text("How can I help you today?", color = MutedText, fontSize = 15.sp)
                                inner()
                            }
                        }
                    )
                    Spacer(Modifier.height(7.dp))
                    Row(Modifier.fillMaxWidth().height(30.dp), verticalAlignment = Alignment.CenterVertically) {
                        Row(Modifier.weight(1f), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text("+", color = SecondaryText, fontSize = 21.sp,
                                modifier = Modifier.clickable { attachSheetOpen = true }.padding(horizontal = 5.dp, vertical = 2.dp))
                            Row(Modifier.clip(RoundedCornerShape(8.dp)).background(Color(0xFF252523)).padding(2.dp), verticalAlignment = Alignment.CenterVertically) {
                                Text("Chat", color = if (!coworkMode) PrimaryText else MutedText, fontSize = 11.sp,
                                    modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(if (!coworkMode) Color(0xFF41413D) else Color.Transparent)
                                        .clickable { coworkMode = false }.padding(horizontal = 8.dp, vertical = 5.dp))
                                Text("Cowork", color = if (coworkMode) PrimaryText else MutedText, fontSize = 11.sp,
                                    modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(if (coworkMode) Color(0xFF41413D) else Color.Transparent)
                                        .clickable { coworkMode = true }.padding(horizontal = 8.dp, vertical = 5.dp))
                            }
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(modelName, color = SecondaryText, fontSize = 10.5.sp, maxLines = 1,
                                modifier = Modifier.widthIn(max = 112.dp).clickable { modelSheetOpen = true }.padding(horizontal = 5.dp, vertical = 6.dp))
                            Box(
                                Modifier.size(30.dp).clip(CircleShape)
                                    .background(if (draft.isBlank()) Color(0xFF41413D) else Accent)
                                    .clickable(enabled = !busy) { if (draft.isNotBlank()) onSend() else attachSheetOpen = true },
                                contentAlignment = Alignment.Center
                            ) {
                                Text(if (draft.isBlank()) "◉" else "↑",
                                    color = if (draft.isBlank()) SecondaryText else Color(0xFF171411), fontSize = 18.sp)
                            }
                        }
                    }
                }
                Text("REPLIK can make mistakes. Check important information.", color = MutedText, fontSize = 9.5.sp,
                    modifier = Modifier.fillMaxWidth().padding(top = 6.dp), textAlign = TextAlign.Center)
            }
        }

        if (drawerOpen) {
            Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.48f)).clickable { drawerOpen = false })
            Column(
                Modifier.align(Alignment.CenterStart).fillMaxHeight().width(280.dp)
                    .background(Color(0xFF1F1F1F)).padding(horizontal = 12.dp, vertical = 12.dp)
            ) {
                Row(Modifier.fillMaxWidth().padding(bottom = 18.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("☷", color = SecondaryText, fontSize = 20.sp,
                        modifier = Modifier.clickable { drawerOpen = false }.padding(7.dp))
                    Text("Claude", color = PrimaryText, fontSize = 20.sp, fontWeight = FontWeight.Medium)
                }
                val navItems = listOf("＋   New", "⌕   Search", "▣   Projects", "▤   Your library", "</>   Code", "◇   Explore", "⧉   Plugins")
                navItems.forEachIndexed { index, item ->
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(9.dp))
                            .background(if (index == 0) Color(0xFF343431) else Color.Transparent)
                            .clickable(enabled = index == 0) { drawerOpen = false }
                            .padding(horizontal = 12.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(item, color = if (index == 0) PrimaryText else SecondaryText, fontSize = 13.sp)
                        if (index != 0) Text("⌑", color = MutedText, fontSize = 11.sp)
                    }
                }
                Spacer(Modifier.weight(1f))
                Divider(color = Color.White.copy(alpha = 0.08f))
                Row(Modifier.fillMaxWidth().clickable { onLogout() }.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("Sign out", color = SecondaryText, fontSize = 13.sp)
                }
            }
        }

        if (modelSheetOpen) {
            Dialog(onDismissRequest = { modelSheetOpen = false }, properties = DialogProperties(usePlatformDefaultWidth = false)) {
                Box(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
                    Column(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(topStart = 22.dp, topEnd = 22.dp))
                            .background(Color(0xFF30302E)).padding(start = 16.dp, end = 16.dp, top = 16.dp, bottom = 22.dp)
                            .heightIn(max = 620.dp).verticalScroll(rememberScrollState())
                    ) {
                        Text("انتخاب مدل هوش مصنوعی", color = PrimaryText, fontSize = 15.sp, fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(bottom = 12.dp))
                        providers.forEach { item ->
                            Column(Modifier.fillMaxWidth().padding(bottom = 7.dp).clip(RoundedCornerShape(13.dp)).background(SurfaceDark)) {
                                Row(
                                    Modifier.fillMaxWidth().clickable { expandedProvider = if (expandedProvider == item.id) "" else item.id }
                                        .padding(horizontal = 13.dp, vertical = 15.dp),
                                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Box(Modifier.size(8.dp).background(if (provider == item.id) Accent else MutedText.copy(alpha = 0.55f), CircleShape))
                                        Spacer(Modifier.width(10.dp))
                                        Text(item.name, color = PrimaryText, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                                    }
                                    Text(item.subtitle + "   " + if (expandedProvider == item.id) "⌄" else "›", color = MutedText, fontSize = 11.sp)
                                }
                                if (expandedProvider == item.id) {
                                    Column(Modifier.padding(start = 9.dp, end = 9.dp, bottom = 9.dp).clip(RoundedCornerShape(10.dp))
                                        .background(Color(0xFF252523)).padding(6.dp)) {
                                        item.models.forEach { model ->
                                            Row(
                                                Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp))
                                                    .background(if (model.id == modelId) Accent.copy(alpha = 0.13f) else Color.Transparent)
                                                    .clickable { onModelSelected(model.name, model.id, item.id); modelSheetOpen = false }
                                                    .padding(horizontal = 11.dp, vertical = 13.dp),
                                                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween
                                            ) {
                                                Text(model.name, color = PrimaryText, fontSize = 12.5.sp)
                                                Text(if (model.id == modelId) "✓  " + model.tier else model.tier,
                                                    color = if (model.id == modelId) Accent else MutedText, fontSize = 10.5.sp)
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        if (attachSheetOpen) {
            Dialog(onDismissRequest = { attachSheetOpen = false }, properties = DialogProperties(usePlatformDefaultWidth = false)) {
                Box(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
                    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp))
                        .background(Color(0xFF30302E)).padding(18.dp)) {
                        Text("Add to prompt", color = PrimaryText, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                        listOf("Attach files", "Attach image", "Plan mode", "Choose project").forEach {
                            Text(it, color = SecondaryText, fontSize = 14.sp,
                                modifier = Modifier.fillMaxWidth().clickable { attachSheetOpen = false }.padding(vertical = 14.dp))
                        }
                    }
                }
            }
        }
    }
}

private data class NativeModel(val name: String, val id: String, val tier: String)
private data class NativeModelProvider(val id: String, val name: String, val subtitle: String, val models: List<NativeModel>)

@Composable
private fun BrandHeader() {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        androidx.compose.foundation.Image(painter = painterResource(R.drawable.replik_mark), contentDescription = "REPLIK", modifier = Modifier.size(42.dp))
        Spacer(Modifier.height(4.dp))
        Text("REPLIK", color = PrimaryText, fontSize = 22.sp, fontWeight = FontWeight.Bold, letterSpacing = 3.sp)
    }
}

@Composable
private fun NativeField(
    label: String, value: String, onValue: (String) -> Unit,
    keyboard: KeyboardType = KeyboardType.Text, password: Boolean = false
) {
    Column(Modifier.fillMaxWidth()) {
        Text(label, color = SecondaryText, fontSize = 12.sp, modifier = Modifier.padding(bottom = 6.dp))
        OutlinedTextField(
            value = value, onValueChange = onValue, modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            visualTransformation = if (password) PasswordVisualTransformation() else androidx.compose.ui.text.input.VisualTransformation.None,
            keyboardOptions = KeyboardOptions(keyboardType = if (password) KeyboardType.Password else keyboard),
            shape = RoundedCornerShape(13.dp),
            colors = OutlinedTextFieldDefaults.colors(
                focusedBorderColor = Accent, unfocusedBorderColor = Color(0xFF45433F),
                focusedTextColor = PrimaryText, unfocusedTextColor = PrimaryText,
                cursorColor = Accent
            )
        )
    }
}

@Composable
private fun PrimaryAction(label: String, busy: Boolean, onClick: () -> Unit) {
    Button(
        onClick = onClick, enabled = !busy,
        modifier = Modifier.fillMaxWidth().height(52.dp),
        shape = RoundedCornerShape(13.dp),
        colors = ButtonDefaults.buttonColors(containerColor = Accent, contentColor = Color(0xFF171411))
    ) { Text(label, fontWeight = FontWeight.Bold, fontSize = 14.sp) }
}

@Composable
private fun StatusText(message: String, error: Boolean) {
    Text(
        message,
        color = if (error) Color(0xFFE58B83) else Color(0xFF78C9A4),
        fontSize = 12.sp, textAlign = TextAlign.Center,
        modifier = Modifier.fillMaxWidth().padding(top = 12.dp)
    )
}

private object NativeApi {
    const val ApiRoot = "https://madar-jmy5.onrender.com/api"
    const val AuthRoot = "https://madar-railway-production-04ec2fc5.up.railway.app/api"

    suspend fun post(url: String, body: JSONObject, token: String? = null): JSONObject =
        withContext(Dispatchers.IO) { request(url, "POST", body, token) }

    suspend fun get(url: String, token: String? = null): JSONObject =
        withContext(Dispatchers.IO) { request(url, "GET", null, token) }

    private fun request(url: String, method: String, body: JSONObject?, token: String?): JSONObject {
        val connection = (URL(url).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 20000
            readTimeout = if (url.contains("/ai/chat")) 600000 else 30000
            setRequestProperty("Accept", "application/json")
            if (body != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
            }
            if (!token.isNullOrBlank()) setRequestProperty("Authorization", "Bearer $token")
        }
        try {
            if (body != null) connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            val code = connection.responseCode
            val stream = if (code in 200..299) connection.inputStream else connection.errorStream
            val raw = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
            val json = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
            if (code !in 200..299 || json.optBoolean("ok").not() && json.has("ok")) {
                throw IllegalStateException(json.optString("message").ifBlank { "درخواست با خطای $code روبه‌رو شد." })
            }
            return json
        } finally {
            connection.disconnect()
        }
    }
}
