[CmdletBinding()]
param([switch]$ConfigureRedirects,[string]$OAuthFile,[string]$PublicWebUrl)
$ErrorActionPreference = 'Stop'
$projectRef = 'lvixlwxosoyqpjuzcyvo'
$projectRoot = Split-Path -Parent $PSScriptRoot
$mobile = Get-Content -LiteralPath (Join-Path $projectRoot 'mobile.config.json') -Raw | ConvertFrom-Json
$callback = "https://$projectRef.supabase.co/auth/v1/callback"
$nativeRedirect = $mobile.authScheme + '://auth/callback'
if ($PublicWebUrl) {
 $webUri = [uri]$PublicWebUrl
 if ($webUri.Scheme -ne 'https' -or $webUri.UserInfo -or $webUri.Query -or $webUri.Fragment -or $webUri.AbsolutePath -ne '/' -or $webUri.Host -ne 'playlistmusicos.netlify.app') { throw 'Usar la URL HTTPS confirmada de Playlist Musicos, sin rutas ni parametros.' }
 $PublicWebUrl = $webUri.GetLeftPart([UriPartial]::Authority)
}
$token = $env:SUPABASE_ACCESS_TOKEN
if (-not $token) {
 if (-not ('PlaylistMusicosSupabaseCredential' -as [type])) {
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class PlaylistMusicosSupabaseCredential {
 [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
 private struct Credential {
  public uint Flags, Type; public string TargetName, Comment;
  public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
  public uint CredentialBlobSize; public IntPtr CredentialBlob;
  public uint Persist, AttributeCount; public IntPtr Attributes;
  public string TargetAlias, UserName;
 }
 [DllImport("advapi32.dll", EntryPoint="CredReadW", CharSet=CharSet.Unicode, SetLastError=true)]
 private static extern bool CredRead(string target,uint type,uint flags,out IntPtr credential);
 [DllImport("advapi32.dll")] private static extern void CredFree(IntPtr credential);
 public static byte[] ReadSupabase() {
  foreach (string target in new[]{"Supabase CLI:supabase","Supabase CLI:access-token"}) {
   IntPtr pointer;
   if (!CredRead(target,1,0,out pointer)) continue;
   try {
    Credential credential=(Credential)Marshal.PtrToStructure(pointer,typeof(Credential));
    byte[] bytes=new byte[credential.CredentialBlobSize];
    Marshal.Copy(credential.CredentialBlob,bytes,0,bytes.Length);
    return bytes;
   } finally { CredFree(pointer); }
  }
  return null;
 }
}
'@
 }
 $credentialBytes = [PlaylistMusicosSupabaseCredential]::ReadSupabase()
 if ($credentialBytes) {
  if ($credentialBytes -contains 0) { $token = [Text.Encoding]::Unicode.GetString($credentialBytes).TrimEnd([char]0) }
  else { $token = [Text.Encoding]::UTF8.GetString($credentialBytes) }
  [Array]::Clear($credentialBytes,0,$credentialBytes.Length)
 }
 if (-not $token) {
  $tokenPath = Join-Path $env:USERPROFILE '.supabase/access-token'
  if (Test-Path -LiteralPath $tokenPath) { $token = [IO.File]::ReadAllText($tokenPath).Trim() }
 }
}
if ($token -and $token.StartsWith('go-keyring-base64:')) {
 $token = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($token.Substring(18)))
}
if (-not $token -or $token -notmatch '^sbp_(oauth_|v0_)?[a-f0-9]{40}$') { throw 'No hay una sesion valida de Supabase. Ejecuta supabase login.' }
$headers = @{Authorization='Bearer '+$token}
$api = "https://api.supabase.com/v1/projects/$projectRef/config/auth"
function Invoke-PlaylistAuthApi([string]$Method,[hashtable]$Payload) {
 try {
  if ($Method -eq 'GET') { return Invoke-RestMethod -Uri $api -Headers $headers -Method Get }
  return Invoke-RestMethod -Uri $api -Headers $headers -Method Patch -ContentType 'application/json' -Body ([Text.Encoding]::UTF8.GetBytes(($Payload | ConvertTo-Json -Depth 5 -Compress)))
 } catch { throw "No se pudo $Method la configuracion Auth de Playlist Musicos. Revisar acceso al proyecto; no se imprimen credenciales." }
}
try {
 $current = Invoke-PlaylistAuthApi 'GET' @{}
 $patch = @{}
 if ($ConfigureRedirects -or $OAuthFile -or $PublicWebUrl) {
  $redirects = @('http://localhost:5174','http://localhost:5174/','http://127.0.0.1:5174','http://127.0.0.1:5174/','http://localhost:4174','http://localhost:4174/',$nativeRedirect)
  $redirects += @(([string]$current.uri_allow_list).Split(',') | ForEach-Object { $_.Trim() } | Where-Object { $_ -and $_ -notin @('/','/index.html') })
  if ($PublicWebUrl) { $redirects += @($PublicWebUrl,($PublicWebUrl+'/'),($PublicWebUrl+'/index.html')); $patch.site_url = $PublicWebUrl }
  $patch.uri_allow_list = (@($redirects | Select-Object -Unique) -join ',')
  if (-not $PublicWebUrl -and (-not $current.site_url -or $current.site_url -in @('http://localhost:3000','http://localhost:3000/'))) { $patch.site_url = 'http://localhost:5174' }
 }
 if ($OAuthFile) {
  $oauth = Get-Content -LiteralPath $OAuthFile -Raw | ConvertFrom-Json
  if (-not $oauth.web -or -not $oauth.web.client_secret -or $oauth.web.client_id -notmatch '^[a-zA-Z0-9._-]+\.apps\.googleusercontent\.com$') { throw 'Se requiere el JSON de un cliente OAuth tipo Aplicacion web.' }
  if ($callback -notin @($oauth.web.redirect_uris)) { throw 'El cliente Google no autoriza el callback de este Supabase. Corregirlo en Google Cloud antes de continuar.' }
  $patch.external_google_client_id = [string]$oauth.web.client_id
  $patch.external_google_secret = [string]$oauth.web.client_secret
  $patch.external_google_enabled = $true
  $patch.external_google_skip_nonce_check = $false
 }
 if ($patch.Count) { $null = Invoke-PlaylistAuthApi 'PATCH' $patch; $current = Invoke-PlaylistAuthApi 'GET' @{} }
 $configuredRedirects = @(([string]$current.uri_allow_list).Split(','))
 if (($ConfigureRedirects -or $OAuthFile) -and $nativeRedirect -notin $configuredRedirects) { throw 'Supabase no confirmo el retorno a Android.' }
 if ($PublicWebUrl -and ($current.site_url.TrimEnd('/') -ne $PublicWebUrl -or ($PublicWebUrl+'/') -notin $configuredRedirects)) { throw 'Supabase no confirmo el retorno web.' }
 if ($OAuthFile -and (-not $current.external_google_enabled -or $current.external_google_client_id -ne $oauth.web.client_id)) { throw 'Supabase no confirmo el proveedor Google.' }
 [ordered]@{project=$projectRef;googleEnabled=[bool]$current.external_google_enabled;googleClientConfigured=[bool]$current.external_google_client_id;siteUrl=$current.site_url;redirects=$configuredRedirects;googleCallback=$callback} | ConvertTo-Json -Depth 4
} finally {
 if ($patch) { $patch.Remove('external_google_secret') }
 $token=$null; $headers=$null; $oauth=$null; $current=$null
}
