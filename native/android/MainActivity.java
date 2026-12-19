package com.playlistmusicos.app;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
 @Override public void onCreate(Bundle savedInstanceState) {
  registerPlugin(StageDevicePlugin.class);
  registerPlugin(PlayMembershipsPlugin.class);
  super.onCreate(savedInstanceState);
 }
}
