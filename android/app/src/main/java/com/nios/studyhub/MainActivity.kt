package com.nios.studyhub

import android.content.Intent
import android.os.Bundle
import androidx.activity.viewModels
import androidx.appcompat.app.AppCompatActivity
import androidx.navigation.fragment.NavHostFragment
import androidx.navigation.ui.setupWithNavController
import com.nios.studyhub.databinding.ActivityMainBinding
import com.nios.studyhub.util.Prefs
import com.nios.studyhub.viewmodel.SharedViewModel

class MainActivity : AppCompatActivity() {

    private lateinit var b: ActivityMainBinding
    val vm: SharedViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val prefs = Prefs(this)
        if (prefs.serverUrl == null) {
            startActivity(Intent(this, SetupActivity::class.java))
            finish()
            return
        }

        b = ActivityMainBinding.inflate(layoutInflater)
        setContentView(b.root)

        val navHost = supportFragmentManager
            .findFragmentById(R.id.nav_host_fragment) as NavHostFragment
        val navController = navHost.navController

        b.bottomNav.setupWithNavController(navController)

        // Initialise shared data once
        vm.init(prefs.serverUrl!!)
    }
}
