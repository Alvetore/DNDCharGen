using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Кузница героев")]
[assembly: AssemblyProduct("Кузница героев")]
[assembly: AssemblyCompany("Alvetore")]
[assembly: AssemblyVersion("3.1.13.0")]
[assembly: AssemblyInformationalVersion("3.1.13")]

internal sealed class Forge : Form
{
    const string Host = "forge.example";
    const string Home = "https://" + Host + "/index.html";
    const string PrintPrefix = "printPdf:";
    const int MaxPdf = 8 * 1024 * 1024;
    readonly WebView2 web = new WebView2();
    readonly string profile;

    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        bool first;
        using (var instance = new Mutex(true, @"Local\Alvetore.KuznitsaGeroev", out first))
        {
            if (!first)
            {
                MessageBox.Show("Кузница уже открыта. Выберите её окно на панели задач.", "Кузница героев");
                return;
            }
            // A stable origin and profile keep the library independent of the ZIP's location.
            var data = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            Application.Run(new Forge(Path.Combine(data, "Alvetore", "KuznitsaGeroev", "WebView2")));
        }
    }

    internal Forge(string profileFolder)
    {
        profile = profileFolder;
        Text = "Кузница героев 3.1.13";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(640, 480);
        Size = new Size(1320, 900);
        WindowState = FormWindowState.Maximized;
        BackColor = web.DefaultBackgroundColor = Color.FromArgb(12, 16, 25);
        web.Dock = DockStyle.Fill;
        Controls.Add(web);
    }

    protected override async void OnShown(EventArgs args)
    {
        base.OnShown(args);
        try
        {
            var folder = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "site");
            if (!File.Exists(Path.Combine(folder, "index.html")))
                throw new FileNotFoundException("Распакуйте архив полностью, включая папку site.");
            var environment = await CoreWebView2Environment.CreateAsync(null, profile);
            if (IsDisposed) return;
            await web.EnsureCoreWebView2Async(environment);
            if (IsDisposed) return;
            var core = web.CoreWebView2;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsPasswordAutosaveEnabled = false;
            core.Settings.IsGeneralAutofillEnabled = false;
            core.SetVirtualHostNameToFolderMapping(Host, folder, CoreWebView2HostResourceAccessKind.Deny);
            core.NavigationStarting += (sender, e) => {
                if (e.Uri == Home) return;
                e.Cancel = true;
                if (e.IsUserInitiated) OpenExternal(e.Uri);
            };
            core.NewWindowRequested += (sender, e) => {
                e.Handled = true;
                if (e.IsUserInitiated) OpenExternal(e.Uri);
            };
            core.PermissionRequested += (sender, e) => e.State = CoreWebView2PermissionState.Deny;
            core.Settings.IsWebMessageEnabled = true;
            core.WebMessageReceived += PrintRequested;
            core.DownloadStarting += SaveDocument;
            core.Navigate(Home);
        }
        catch (WebView2RuntimeNotFoundException)
        {
            if (MessageBox.Show("Для работы Кузницы установите Microsoft Edge WebView2 Runtime. Открыть страницу Microsoft?",
                Text, MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
                OpenExternal("https://developer.microsoft.com/microsoft-edge/webview2/");
            Close();
        }
        catch (Exception ex)
        {
            if (IsDisposed) return;
            MessageBox.Show("Не удалось открыть Кузницу.\n" + ex.Message, Text, MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
        }
    }

    static byte[] DecodePdf(string message)
    {
        if (message.Length - PrintPrefix.Length > ((MaxPdf + 2) / 3) * 4) return null;
        byte[] bytes;
        try { bytes = Convert.FromBase64String(message.Substring(PrintPrefix.Length)); }
        catch (FormatException) { return null; }
        if (bytes.Length < 5 || bytes.Length > MaxPdf ||
            System.Text.Encoding.ASCII.GetString(bytes, 0, 5) != "%PDF-") return null;
        return bytes;
    }

    void PrintRequested(object sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (e.Source != Home || web.CoreWebView2.Source != Home) return;
        string message;
        try { message = e.TryGetWebMessageAsString(); }
        catch (ArgumentException) { return; }
        if (message == null || !message.StartsWith(PrintPrefix, StringComparison.Ordinal)) return;
        var pdf = DecodePdf(message);
        BeginInvoke(new Action(() => {
            if (IsDisposed || !Enabled) return;
            if (pdf == null) MessageBox.Show(this, "Не удалось прочитать PDF для печати.", Text);
            else PreviewPdf(pdf);
        }));
    }

    void PreviewPdf(byte[] pdf)
    {
        // The preview has no host bridge or site mapping. Serve just this PDF from memory.
        const string url = "https://print.forge.example/Cyberpunk-RED.pdf";
        using (var preview = new Form {
            Text = "Cyberpunk RED · Печать", Icon = Icon, StartPosition = FormStartPosition.CenterParent,
            Size = new Size(Math.Min(Width, 1000), Math.Min(Height, 1000)), MinimumSize = new Size(480, 360)
        })
        {
            var viewer = new WebView2 { Dock = DockStyle.Fill };
            var print = new Button { Dock = DockStyle.Top, Height = 40, Text = "Загружаю PDF…", Enabled = false };
            preview.Controls.Add(viewer);
            preview.Controls.Add(print);
            preview.Shown += async (sender, args) => {
                try
                {
                    var environment = web.CoreWebView2.Environment;
                    await viewer.EnsureCoreWebView2Async(environment);
                    if (preview.IsDisposed) return;
                    var core = viewer.CoreWebView2;
                    core.Settings.AreHostObjectsAllowed = false;
                    core.Settings.IsWebMessageEnabled = false;
                    core.Settings.AreDevToolsEnabled = false;
                    core.Settings.HiddenPdfToolbarItems = CoreWebView2PdfToolbarItems.Save | CoreWebView2PdfToolbarItems.SaveAs;
                    core.NavigationStarting += (s, e) => e.Cancel = e.Uri != url;
                    core.NewWindowRequested += (s, e) => e.Handled = true;
                    core.PermissionRequested += (s, e) => e.State = CoreWebView2PermissionState.Deny;
                    core.DownloadStarting += (s, e) => e.Cancel = true;
                    core.AddWebResourceRequestedFilter(url, CoreWebView2WebResourceContext.All);
                    core.WebResourceRequested += (s, e) => {
                        e.Response = environment.CreateWebResourceResponse(new MemoryStream(pdf, false), 200, "OK",
                            "Content-Type: application/pdf\r\nContent-Disposition: inline\r\nCache-Control: no-store\r\nContent-Length: " + pdf.Length);
                    };
                    print.Click += (s, e) => {
                        try { core.ShowPrintUI(CoreWebView2PrintDialogKind.System); }
                        catch (Exception) { MessageBox.Show(preview, "Нажмите значок принтера на панели PDF.", preview.Text); }
                    };
                    core.NavigationCompleted += (s, e) => {
                        print.Enabled = e.IsSuccess;
                        print.Text = e.IsSuccess ? "Печать…" : "Не удалось открыть PDF. Скачайте его через «Экспорт».";
                    };
                    core.Navigate(url);
                }
                catch (Exception)
                {
                    if (!preview.IsDisposed) print.Text = "Не удалось открыть PDF. Скачайте его через «Экспорт».";
                }
            };
            preview.ShowDialog(this);
        }
    }

    void OpenExternal(string url)
    {
        Uri uri;
        if (!Uri.TryCreate(url, UriKind.Absolute, out uri) || uri.Scheme != "https" || uri.Host == Host) return;
        try { Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true }); }
        catch (System.ComponentModel.Win32Exception) { MessageBox.Show("Не удалось открыть браузер.", Text); }
    }

    static string DownloadExtension(string uri, string mime, string path)
    {
        if (String.IsNullOrEmpty(uri) || !uri.StartsWith("blob:https://" + Host + "/", StringComparison.Ordinal))
            return null;
        var extension = Path.GetExtension(path);
        if (String.Equals(extension, ".pdf", StringComparison.OrdinalIgnoreCase) &&
            String.Equals(mime, "application/pdf", StringComparison.OrdinalIgnoreCase)) return "pdf";
        if (String.Equals(extension, ".json", StringComparison.OrdinalIgnoreCase) &&
            String.Equals(mime, "application/json", StringComparison.OrdinalIgnoreCase)) return "json";
        return null;
    }

    void SaveDocument(object sender, CoreWebView2DownloadStartingEventArgs e)
    {
        var extension = DownloadExtension(e.DownloadOperation.Uri, e.DownloadOperation.MimeType, e.ResultFilePath);
        if (extension == null)
        {
            e.Cancel = true;
            return;
        }
        var deferral = e.GetDeferral();
        // A modal Windows dialog must run outside the WebView2 event callback.
        BeginInvoke(new Action(() => {
            try
            {
                using (var dialog = new SaveFileDialog {
                    FileName = Path.GetFileName(e.ResultFilePath), DefaultExt = extension,
                    Filter = extension == "pdf" ? "Лист персонажа (*.pdf)|*.pdf" : "Персонаж (*.json)|*.json",
                    OverwritePrompt = true
                })
                {
                    dialog.FileOk += (picker, args) => {
                        if (!String.Equals(Path.GetExtension(dialog.FileName), "." + extension, StringComparison.OrdinalIgnoreCase))
                        {
                            args.Cancel = true;
                            MessageBox.Show(this, "Сохраните файл с расширением ." + extension, Text);
                        }
                    };
                    e.Cancel = dialog.ShowDialog(this) != DialogResult.OK;
                    if (!e.Cancel) e.ResultFilePath = dialog.FileName;
                }
            }
            catch (Exception)
            {
                e.Cancel = true;
                MessageBox.Show(this, "Не удалось сохранить файл. Выберите другую папку.", Text);
            }
            finally { deferral.Complete(); }
        }));
    }
}
