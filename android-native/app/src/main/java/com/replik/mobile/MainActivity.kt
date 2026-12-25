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
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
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
                                            .put("model", "gemini")
                                            .put("modelId", "gemini-3.8-flash")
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
    busy: Boolean, onLogout: () -> Unit, onSend: () -> Unit
) {
    Column(Modifier.fillMaxSize().background(Bg)) {
        Row(
            Modifier.fillMaxWidth().background(SurfaceDark).padding(horizontal = 18.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                androidx.compose.foundation.Image(painter = painterResource(R.drawable.replik_mark), contentDescription = null, modifier = Modifier.size(24.dp))
                Spacer(Modifier.width(9.dp))
                Text("REPLIK", color = PrimaryText, fontWeight = FontWeight.Bold, letterSpacing = 2.sp, fontSize = 17.sp)
            }
            TextButton(onClick = onLogout) { Text("خروج", color = SecondaryText) }
        }
        if (messages.isEmpty()) {
            Column(
                Modifier.weight(1f).fillMaxWidth().padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center
            ) {
                androidx.compose.foundation.Image(painter = painterResource(R.drawable.replik_mark), contentDescription = null, modifier = Modifier.size(44.dp))
                Spacer(Modifier.height(12.dp))
                Text("چه کاری از دستم برمیاد؟", color = PrimaryText, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(7.dp))
                Text("پیامت را بنویس تا گفتگو را شروع کنیم.", color = SecondaryText, fontSize = 13.sp)
            }
        } else {
            LazyColumn(
                Modifier.weight(1f).fillMaxWidth().padding(horizontal = 14.dp),
                contentPadding = PaddingValues(vertical = 18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(messages) { message ->
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = if (message.fromUser) Arrangement.End else Arrangement.Start) {
                        Surface(
                            color = if (message.fromUser) SurfaceLift else SurfaceDark,
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.fillMaxWidth(0.88f)
                        ) {
                            Text(message.text, color = PrimaryText, fontSize = 14.sp, lineHeight = 23.sp, modifier = Modifier.padding(14.dp))
                        }
                    }
                }
                if (busy) item {
                    Text("REPLIK در حال نوشتن پاسخ است…", color = MutedText, fontSize = 12.sp, modifier = Modifier.padding(8.dp))
                }
            }
        }
        Surface(color = SurfaceDark, tonalElevation = 2.dp) {
            Row(
                Modifier.fillMaxWidth().navigationBarsPadding().imePadding().padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.Bottom
            ) {
                OutlinedTextField(
                    value = draft, onValueChange = onDraft,
                    modifier = Modifier.weight(1f),
                    placeholder = { Text("پیامت را بنویس…", color = MutedText) },
                    shape = RoundedCornerShape(16.dp),
                    maxLines = 5,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Accent, unfocusedBorderColor = Color(0xFF45433F),
                        focusedTextColor = PrimaryText, unfocusedTextColor = PrimaryText,
                        cursorColor = Accent
                    )
                )
                Spacer(Modifier.width(8.dp))
                Button(
                    onClick = onSend, enabled = !busy && draft.isNotBlank(),
                    modifier = Modifier.height(54.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = Accent, contentColor = Color(0xFF171411))
                ) { Text("ارسال", fontWeight = FontWeight.Bold) }
            }
        }
    }
}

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
