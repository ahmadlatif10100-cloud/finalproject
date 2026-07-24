// Online MP3 Player - Full Featured Music Player

class MP3Player {
    constructor() {
        // State
        this.playlist = [];
        this.currentIndex = -1;
        this.isPlaying = false;
        this.isShuffled = false;
        this.isRepeated = false;
        this.volume = 70;
        this.favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
        this.searchType = 'search';
        this.currentSong = null;
        this.theme = localStorage.getItem('theme') || 'light';
        this.isDragging = false;
        
        // API Configuration
        this.API_URL = window.API_URL || 'https://api.online-mp3-player.com';
        
        // DOM Elements
        this.audio = document.getElementById('audioPlayer');
        this.initElements();
        this.initEventListeners();
        this.loadPlaylist();
        this.updateUI();
        this.applyTheme();
        this.registerServiceWorker();
        this.checkPWAInstall();
    }
    
    initElements() {
        this.elements = {
            searchInput: document.getElementById('searchInput'),
            searchBtn: document.getElementById('searchBtn'),
            resultsSection: document.getElementById('resultsSection'),
            resultsGrid: document.getElementById('resultsGrid'),
            resultCount: document.getElementById('resultCount'),
            playlistContainer: document.getElementById('playlistContainer'),
            playlistCount: document.getElementById('playlistCount'),
            songTitle: document.getElementById('songTitle'),
            songArtist: document.getElementById('songArtist'),
            albumArt: document.getElementById('albumArt'),
            playBtn: document.getElementById('playBtn'),
            prevBtn: document.getElementById('prevBtn'),
            nextBtn: document.getElementById('nextBtn'),
            shuffleBtn: document.getElementById('shuffleBtn'),
            repeatBtn: document.getElementById('repeatBtn'),
            favoriteBtn: document.getElementById('favoriteBtn'),
            progressFill: document.getElementById('progressFill'),
            progressHover: document.getElementById('progressHover'),
            currentTime: document.getElementById('currentTime'),
            durationTime: document.getElementById('durationTime'),
            volumeSlider: document.getElementById('volumeSlider'),
            volumePercent: document.getElementById('volumePercent'),
            volumeIcon: document.getElementById('volumeIcon'),
            clearPlaylist: document.getElementById('clearPlaylist'),
            savePlaylist: document.getElementById('savePlaylist'),
            sortPlaylist: document.getElementById('sortPlaylist'),
            themeToggle: document.getElementById('themeToggle'),
            pwaInstallBtn: document.getElementById('pwaInstallBtn'),
            notification: document.getElementById('notification'),
            notificationMessage: document.getElementById('notificationMessage')
        };
    }
    
    initEventListeners() {
        // Search
        this.elements.searchBtn.addEventListener('click', () => this.search());
        this.elements.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.search();
        });
        
        // Search options
        document.querySelectorAll('.option-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.searchType = btn.dataset.type;
                
                const placeholders = {
                    'search': 'Cari lagu...',
                    'url': 'Paste URL lagu...',
                    'trending': 'Tekan cari untuk melihat trending'
                };
                this.elements.searchInput.placeholder = placeholders[this.searchType] || 'Cari lagu...';
                
                if (this.searchType === 'trending') {
                    this.searchTrending();
                }
            });
        });
        
        // Player controls
        this.elements.playBtn.addEventListener('click', () => this.togglePlay());
        this.elements.prevBtn.addEventListener('click', () => this.previous());
        this.elements.nextBtn.addEventListener('click', () => this.next());
        this.elements.shuffleBtn.addEventListener('click', () => this.toggleShuffle());
        this.elements.repeatBtn.addEventListener('click', () => this.toggleRepeat());
        this.elements.favoriteBtn.addEventListener('click', () => this.toggleFavorite());
        
        // Volume
        this.elements.volumeSlider.addEventListener('input', (e) => {
            this.volume = parseInt(e.target.value);
            this.audio.volume = this.volume / 100;
            this.elements.volumePercent.textContent = `${this.volume}%`;
            this.updateVolumeIcon();
        });
        
        this.elements.volumeIcon.addEventListener('click', () => {
            if (this.volume > 0) {
                this.lastVolume = this.volume;
                this.volume = 0;
                this.audio.volume = 0;
            } else {
                this.volume = this.lastVolume || 70;
                this.audio.volume = this.volume / 100;
            }
            this.elements.volumeSlider.value = this.volume;
            this.elements.volumePercent.textContent = `${this.volume}%`;
            this.updateVolumeIcon();
        });
        
        // Audio events
        this.audio.addEventListener('timeupdate', () => this.updateProgress());
        this.audio.addEventListener('loadedmetadata', () => this.updateDuration());
        this.audio.addEventListener('ended', () => this.handleEnded());
        this.audio.addEventListener('error', (e) => this.handleError(e));
        this.audio.addEventListener('play', () => {
            this.isPlaying = true;
            this.updatePlayBtn();
        });
        this.audio.addEventListener('pause', () => {
            this.isPlaying = false;
            this.updatePlayBtn();
        });
        
        // Progress bar
        const progressBar = document.querySelector('.progress-bar');
        progressBar.addEventListener('click', (e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const width = rect.width;
            const percentage = x / width;
            this.audio.currentTime = percentage * this.audio.duration;
        });
        
        progressBar.addEventListener('mousemove', (e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const width = rect.width;
            const percentage = (x / width) * 100;
            this.elements.progressHover.style.width = `${percentage}%`;
        });
        
        progressBar.addEventListener('mouseleave', () => {
            this.elements.progressHover.style.width = '0';
        });
        
        // Playlist actions
        this.elements.clearPlaylist.addEventListener('click', () => this.clearPlaylist());
        this.elements.savePlaylist.addEventListener('click', () => this.savePlaylistToFile());
        this.elements.sortPlaylist.addEventListener('click', () => this.sortPlaylist());
        
        // Theme toggle
        this.elements.themeToggle.addEventListener('click', () => this.toggleTheme());
        
        // PWA Install
        this.elements.pwaInstallBtn.addEventListener('click', () => this.installPWA());
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT') return;
            
            switch(e.code) {
                case 'Space':
                    e.preventDefault();
                    this.togglePlay();
                    break;
                case 'ArrowRight':
                    this.audio.currentTime += 5;
                    break;
                case 'ArrowLeft':
                    this.audio.currentTime -= 5;
                    break;
                case 'ArrowUp':
                    this.volume = Math.min(100, this.volume + 5);
                    this.elements.volumeSlider.value = this.volume;
                    this.audio.volume = this.volume / 100;
                    this.elements.volumePercent.textContent = `${this.volume}%`;
                    break;
                case 'ArrowDown':
                    this.volume = Math.max(0, this.volume - 5);
                    this.elements.volumeSlider.value = this.volume;
                    this.audio.volume = this.volume / 100;
                    this.elements.volumePercent.textContent = `${this.volume}%`;
                    break;
            }
        });
        
        // Drag and drop for playlist
        this.elements.playlistContainer.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
        });
        
        this.elements.playlistContainer.addEventListener('drop', (e) => {
            e.preventDefault();
            const files = e.dataTransfer.files;
            for (let file of files) {
                if (file.type.startsWith('audio/')) {
                    this.addAudioFile(file);
                }
            }
        });
    }
    
    async search() {
        const query = this.elements.searchInput.value.trim();
        if (!query) {
            this.showNotification('Masukkan kata kunci atau URL!', 'warning');
            return;
        }
        
        this.showLoading();
        
        try {
            let results;
            
            if (this.searchType === 'url') {
                results = await this.getAudioInfo(query);
            } else {
                results = await this.searchSongs(query);
            }
            
            this.displayResults(results);
            this.elements.resultsSection.classList.add('active');
            this.elements.resultCount.textContent = `${results.length} lagu ditemukan`;
        } catch (error) {
            console.error('Search error:', error);
            this.showNotification('Gagal mencari lagu. Silakan coba lagi.', 'error');
        } finally {
            this.hideLoading();
        }
    }
    
    async searchTrending() {
        this.showLoading();
        try {
            const results = await this.searchSongs('trending');
            this.displayResults(results);
            this.elements.resultsSection.classList.add('active');
            this.elements.resultCount.textContent = `${results.length} lagu trending`;
        } catch (error) {
            console.error('Trending error:', error);
            this.showNotification('Gagal memuat trending.', 'error');
        } finally {
            this.hideLoading();
        }
    }
    
    async searchSongs(query) {
        try {
            const response = await fetch(`${this.API_URL}/search?q=${encodeURIComponent(query)}`);
            if (!response.ok) throw new Error('Search failed');
            const data = await response.json();
            return data.results || this.getMockResults(query);
        } catch (error) {
            console.warn('Using mock data:', error);
            return this.getMockResults(query);
        }
    }
    
    async getAudioInfo(url) {
        try {
            const response = await fetch(`${this.API_URL}/info?url=${encodeURIComponent(url)}`);
            if (!response.ok) throw new Error('Failed to get audio info');
            const data = await response.json();
            return [data];
        } catch (error) {
            console.warn('Using mock data:', error);
            return this.getMockResults('url');
        }
    }
    
    getMockResults(query) {
        const songs = [
            {
                id: '1',
                title: 'Blinding Lights',
                artist: 'The Weeknd',
                thumbnail: 'https://picsum.photos/60/60?random=1',
                duration: '3:20',
                audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
            },
            {
                id: '2',
                title: 'Levitating',
                artist: 'Dua Lipa',
                thumbnail: 'https://picsum.photos/60/60?random=2',
                duration: '3:23',
                audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
            },
            {
                id: '3',
                title: 'Stay',
                artist: 'The Kid LAROI, Justin Bieber',
                thumbnail: 'https://picsum.photos/60/60?random=3',
                duration: '2:21',
                audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
            },
            {
                id: '4',
                title: 'Montero (Call Me By Your Name)',
                artist: 'Lil Nas X',
                thumbnail: 'https://picsum.photos/60/60?random=4',
                duration: '2:17',
                audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
            },
            {
                id: '5',
                title: 'Good 4 U',
                artist: 'Olivia Rodrigo',
                thumbnail: 'https://picsum.photos/60/60?random=5',
                duration: '2:58',
                audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
            }
        ];
        
        if (query === 'url' || query === 'trending') return [songs[0]];
        
        return songs.filter(song => 
            song.title.toLowerCase().includes(query.toLowerCase()) ||
            song.artist.toLowerCase().includes(query.toLowerCase())
        );
    }
    
    showLoading() {
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'loading';
        loadingDiv.id = 'loadingSpinner';
        loadingDiv.innerHTML = '<i class="fas fa-spinner"></i> Mencari...';
        this.elements.resultsGrid.innerHTML = '';
        this.elements.resultsGrid.appendChild(loadingDiv);
        this.elements.resultsSection.classList.add('active');
    }
    
    hideLoading() {
        const spinner = document.getElementById('loadingSpinner');
        if (spinner) spinner.remove();
    }
    
    displayResults(results) {
        this.elements.resultsGrid.innerHTML = '';
        
        if (!results || results.length === 0) {
            this.elements.resultsGrid.innerHTML = `
                <div class="empty-playlist">
                    <i class="fas fa-search"></i>
                    <p>Tidak ada hasil ditemukan</p>
                </div>
            `;
            return;
        }
        
        results.forEach((song, index) => {
            const item = document.createElement('div');
            item.className = 'result-item';
            item.style.animationDelay = `${index * 0.05}s`;
            item.innerHTML = `
                <img src="${song.thumbnail || '/assets/images/default-album.jpg'}" alt="${song.title}" loading="lazy">
                <div class="info">
                    <h4>${this.escapeHtml(song.title)}</h4>
                    <p>${this.escapeHtml(song.artist || 'Unknown Artist')} • ${song.duration || '0:00'}</p>
                </div>
                <div class="actions">
                    <button class="play-now" data-id="${song.id}"><i class="fas fa-play"></i></button>
                    <button class="add-queue" data-id="${song.id}"><i class="fas fa-plus"></i></button>
                </div>
            `;
            
            item.querySelector('.play-now').addEventListener('click', (e) => {
                e.stopPropagation();
                this.playSong(song);
            });
            
            item.querySelector('.add-queue').addEventListener('click', (e) => {
                e.stopPropagation();
                this.addToPlaylist(song);
            });
            
            this.elements.resultsGrid.appendChild(item);
        });
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    async playSong(song) {
        try {
            // Cek apakah lagu sudah di playlist
            const playlistIndex = this.playlist.findIndex(s => s.id === song.id);
            if (playlistIndex !== -1) {
                this.currentIndex = playlistIndex;
            } else {
                // Tambahkan ke playlist jika belum ada
                this.addToPlaylist(song);
                this.currentIndex = this.playlist.length - 1;
            }
            
            // Dapatkan URL audio
            if (!song.audioUrl) {
                try {
                    const response = await fetch(`${this.API_URL}/stream`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: song.id })
                    });
                    
                    if (response.ok) {
                        const data = await response.json();
                        song.audioUrl = data.audioUrl;
                    } else {
                        // Gunakan mock URL
                        song.audioUrl = `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${Math.floor(Math.random() * 5) + 1}.mp3`;
                    }
                } catch (error) {
                    console.warn('Using fallback audio URL:', error);
                    song.audioUrl = `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${Math.floor(Math.random() * 5) + 1}.mp3`;
                }
            }
            
            this.audio.src = song.audioUrl;
            this.audio.load();
            
            try {
                await this.audio.play();
                this.isPlaying = true;
            } catch (playError) {
                console.warn('Autoplay prevented:', playError);
                this.isPlaying = false;
            }
            
            this.currentSong = song;
            this.updatePlayerUI(song);
            this.updatePlayBtn();
            this.renderPlaylist();
            this.savePlaylist();
            
            this.showNotification(`Memutar: ${song.title}`);
        } catch (error) {
            console.error('Play error:', error);
            this.showNotification('Gagal memutar lagu. Silakan coba lagi.', 'error');
        }
    }
    
    updatePlayerUI(song) {
        this.elements.songTitle.textContent = song.title || 'Unknown Title';
        this.elements.songArtist.textContent = song.artist || 'Unknown Artist';
        this.elements.albumArt.src = song.thumbnail || '/assets/images/default-album.jpg';
        this.elements.albumArt.alt = song.title || 'Album Art';
        
        const isFavorite = this.favorites.some(f => f.id === song.id);
        this.elements.favoriteBtn.innerHTML = isFavorite ? 
            '<i class="fas fa-heart"></i>' : 
            '<i class="far fa-heart"></i>';
        this.elements.favoriteBtn.classList.toggle('active', isFavorite);
        
        // Update document title
        document.title = `${song.title} - Online MP3 Player`;
    }
    
    togglePlay() {
        if (!this.currentSong) {
            if (this.playlist.length > 0) {
                this.playSong(this.playlist[0]);
            } else {
                this.showNotification('Tidak ada lagu dalam daftar putar', 'warning');
            }
            return;
        }
        
        if (this.isPlaying) {
            this.audio.pause();
        } else {
            this.audio.play();
        }
    }
    
    updatePlayBtn() {
        this.elements.playBtn.innerHTML = this.isPlaying ? 
            '<i class="fas fa-pause"></i>' : 
            '<i class="fas fa-play"></i>';
    }
    
    previous() {
        if (this.playlist.length === 0) return;
        
        if (this.isShuffled) {
            let randomIndex;
            do {
                randomIndex = Math.floor(Math.random() * this.playlist.length);
            } while (randomIndex === this.currentIndex && this.playlist.length > 1);
            this.currentIndex = randomIndex;
        } else {
            this.currentIndex = (this.currentIndex - 1 + this.playlist.length) % this.playlist.length;
        }
        
        this.playSong(this.playlist[this.currentIndex]);
    }
    
    next() {
        if (this.playlist.length === 0) return;
        
        if (this.isShuffled) {
            let randomIndex;
            do {
                randomIndex = Math.floor(Math.random() * this.playlist.length);
            } while (randomIndex === this.currentIndex && this.playlist.length > 1);
            this.currentIndex = randomIndex;
        } else {
            this.currentIndex = (this.currentIndex + 1) % this.playlist.length;
        }
        
        this.playSong(this.playlist[this.currentIndex]);
    }
    
    toggleShuffle() {
        this.isShuffled = !this.isShuffled;
        this.elements.shuffleBtn.classList.toggle('active');
        this.elements.shuffleBtn.style.color = this.isShuffled ? '#764ba2' : '';
        this.showNotification(this.isShuffled ? 'Shuffle aktif' : 'Shuffle nonaktif');
    }
    
    toggleRepeat() {
        this.isRepeated = !this.isRepeated;
        this.elements.repeatBtn.classList.toggle('active');
        this.elements.repeatBtn.style.color = this.isRepeated ? '#764ba2' : '';
        this.showNotification(this.isRepeated ? 'Repeat aktif' : 'Repeat nonaktif');
    }
    
    toggleFavorite() {
        if (!this.currentSong) {
            this.showNotification('Tidak ada lagu yang diputar', 'warning');
            return;
        }
        
        const index = this.favorites.findIndex(f => f.id === this.currentSong.id);
        if (index === -1) {
            this.favorites.push({...this.currentSong});
            this.elements.favoriteBtn.innerHTML = '<i class="fas fa-heart"></i>';
            this.elements.favoriteBtn.classList.add('active');
            this.showNotification('Ditambahkan ke favorit ❤️');
        } else {
            this.favorites.splice(index, 1);
            this.elements.favoriteBtn.innerHTML = '<i class="far fa-heart"></i>';
            this.elements.favoriteBtn.classList.remove('active');
            this.showNotification('Dihapus dari favorit');
        }
        
        localStorage.setItem('favorites', JSON.stringify(this.favorites));
    }
    
    addToPlaylist(song) {
        // Cek duplikat
        if (this.playlist.some(s => s.id === song.id)) {
            this.showNotification('Lagu sudah ada di daftar putar!', 'warning');
            return;
        }
        
        this.playlist.push({...song});
        this.renderPlaylist();
        this.savePlaylist();
        this.showNotification(`"${song.title}" ditambahkan ke daftar putar`);
    }
    
    addAudioFile(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const song = {
                id: `file_${Date.now()}`,
                title: file.name.replace(/\.[^/.]+$/, ''),
                artist: 'File Local',
                thumbnail: '/assets/images/default-album.jpg',
                duration: '0:00',
                audioUrl: e.target.result,
                isLocal: true
            };
            this.addToPlaylist(song);
        };
        reader.readAsDataURL(file);
    }
    
    renderPlaylist() {
        const container = this.elements.playlistContainer;
        this.elements.playlistCount.textContent = `(${this.playlist.length})`;
        
        if (this.playlist.length === 0) {
            container.innerHTML = `
                <div class="empty-playlist">
                    <i class="fas fa-music"></i>
                    <p>Daftar putar masih kosong</p>
                    <p class="empty-sub">Cari lagu dan tambahkan ke daftar putar</p>
                    <p class="empty-sub" style="font-size:0.8rem;margin-top:10px;">
                        <i class="fas fa-upload"></i> Drag & drop file audio juga didukung!
                    </p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = '';
        this.playlist.forEach((song, index) => {
            const item = document.createElement('div');
            item.className = 'playlist-item';
            if (index === this.currentIndex && this.currentSong?.id === song.id) {
                item.classList.add('active');
            }
            
            const isFavorite = this.favorites.some(f => f.id === song.id);
            
            item.innerHTML = `
                <div class="info">
                    <img src="${song.thumbnail || '/assets/images/default-album.jpg'}" alt="${song.title}" loading="lazy">
                    <div class="details">
                        <h4>${this.escapeHtml(song.title)} ${isFavorite ? '❤️' : ''}</h4>
                        <p>${this.escapeHtml(song.artist || 'Unknown Artist')}</p>
                    </div>
                </div>
                <div class="actions">
                    <button class="play-playlist" data-index="${index}" title="Putar"><i class="fas fa-play"></i></button>
                    <button class="remove-playlist" data-index="${index}" title="Hapus"><i class="fas fa-times"></i></button>
                </div>
            `;
            
            item.querySelector('.play-playlist').addEventListener('click', (e) => {
                e.stopPropagation();
                this.currentIndex = index;
                this.playSong(song);
            });
            
            item.querySelector('.remove-playlist').addEventListener('click', (e) => {
                e.stopPropagation();
                this.removeFromPlaylist(index);
            });
            
            item.addEventListener('click', () => {
                this.currentIndex = index;
                this.playSong(song);
            });
            
            container.appendChild(item);
        });
        
        // Scroll to active item
        const activeItem = container.querySelector('.playlist-item.active');
        if (activeItem) {
            activeItem.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
    }
    
    removeFromPlaylist(index) {
        this.playlist.splice(index, 1);
        if (this.currentIndex === index) {
            this.currentIndex = -1;
            this.currentSong = null;
            this.audio.pause();
            this.audio.src = '';
            this.isPlaying = false;
            this.updatePlayBtn();
            this.elements.songTitle.textContent = 'Belum ada lagu diputar';
            this.elements.songArtist.textContent = 'Pilih lagu untuk diputar';
            this.elements.albumArt.src = '/assets/images/default-album.jpg';
        } else if (this.currentIndex > index) {
            this.currentIndex--;
        }
        this.renderPlaylist();
        this.savePlaylist();
        this.showNotification('Lagu dihapus dari daftar putar');
    }
    
    clearPlaylist() {
        if (this.playlist.length === 0) return;
        
        if (confirm('Hapus semua lagu dari daftar putar?')) {
            this.playlist = [];
            this.currentIndex = -1;
            this.currentSong = null;
            this.renderPlaylist();
            this.savePlaylist();
            this.audio.pause();
            this.audio.src = '';
            this.isPlaying = false;
            this.updatePlayBtn();
            this.elements.songTitle.textContent = 'Belum ada lagu diputar';
            this.elements.songArtist.textContent = 'Pilih lagu untuk diputar';
            this.elements.albumArt.src = '/assets/images/default-album.jpg';
            this.showNotification('Daftar putar dibersihkan');
        }
    }
    
    sortPlaylist() {
        if (this.playlist.length === 0) return;
        
        const sortBy = confirm('Urutkan berdasarkan judul? (OK) atau artis? (Cancel)');
        this.playlist.sort((a, b) => {
            if (sortBy) {
                return a.title.localeCompare(b.title);
            } else {
                return a.artist.localeCompare(b.artist);
            }
        });
        this.renderPlaylist();
        this.savePlaylist();
        this.showNotification('Daftar putar diurutkan');
    }
    
    updateProgress() {
        if (this.audio.duration) {
            const percentage = (this.audio.currentTime / this.audio.duration) * 100;
            this.elements.progressFill.style.width = `${percentage}%`;
            this.elements.currentTime.textContent = this.formatTime(this.audio.currentTime);
        }
    }
    
    updateDuration() {
        this.elements.durationTime.textContent = this.formatTime(this.audio.duration);
    }
    
    formatTime(seconds) {
        if (isNaN(seconds) || !isFinite(seconds)) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    
    handleEnded() {
        if (this.isRepeated) {
            this.audio.currentTime = 0;
            this.audio.play();
        } else if (this.playlist.length > 0) {
            this.next();
        } else {
            this.isPlaying = false;
            this.updatePlayBtn();
            this.elements.progressFill.style.width = '0%';
            this.elements.currentTime.textContent = '0:00';
        }
    }
    
    handleError(e) {
        console.error('Audio error:', e);
        this.showNotification('Gagal memutar lagu. Skip ke lagu berikutnya...', 'error');
        this.isPlaying = false;
        this.updatePlayBtn();
        
        if (this.playlist.length > 0 && this.currentIndex < this.playlist.length - 1) {
            this.next();
        }
    }
    
    updateVolumeIcon() {
        const icon = this.elements.volumeIcon;
        if (this.volume === 0) {
            icon.className = 'fas fa-volume-mute';
        } else if (this.volume <= 30) {
            icon.className = 'fas fa-volume-down';
        } else {
            icon.className = 'fas fa-volume-up';
        }
    }
    
    savePlaylist() {
        try {
            const data = {
                playlist: this.playlist,
                currentIndex: this.currentIndex
            };
            localStorage.setItem('playlist_data', JSON.stringify(data));
        } catch (e) {
            console.error('Error saving playlist:', e);
        }
    }
    
    savePlaylistToFile() {
        if (this.playlist.length === 0) {
            this.showNotification('Daftar putar kosong!', 'warning');
            return;
        }
        
        const data = {
            name: 'My Playlist',
            songs: this.playlist,
            exportedAt: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `playlist_${new Date().toISOString().slice(0,10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.showNotification('Daftar putar berhasil disimpan!');
    }
    
    loadPlaylist() {
        try {
            const saved = localStorage.getItem('playlist_data');
            if (saved) {
                const data = JSON.parse(saved);
                this.playlist = data.playlist || [];
                this.currentIndex = data.currentIndex || -1;
                this.renderPlaylist();
                
                if (this.currentIndex >= 0 && this.currentIndex < this.playlist.length) {
                    this.playSong(this.playlist[this.currentIndex]);
                }
            }
        } catch (e) {
            console.error('Error loading playlist:', e);
        }
    }
    
    updateUI() {
        this.renderPlaylist();
        this.audio.volume = this.volume / 100;
        this.elements.volumeSlider.value = this.volume;
        this.elements.volumePercent.textContent = `${this.volume}%`;
        this.updateVolumeIcon();
        
        if (this.isShuffled) {
            this.elements.shuffleBtn.classList.add('active');
            this.elements.shuffleBtn.style.color = '#764ba2';
        }
        if (this.isRepeated) {
            this.elements.repeatBtn.classList.add('active');
            this.elements.repeatBtn.style.color = '#764ba2';
        }
    }
    
    // Theme Management
    toggleTheme() {
        this.theme = this.theme === 'light' ? 'dark' : 'light';
        localStorage.setItem('theme', this.theme);
        this.applyTheme();
        this.elements.themeToggle.innerHTML = this.theme === 'light' ? 
            '<i class="fas fa-moon"></i>' : 
            '<i class="fas fa-sun"></i>';
    }
    
    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.theme);
        this.elements.themeToggle.innerHTML = this.theme === 'light' ? 
            '<i class="fas fa-moon"></i>' : 
            '<i class="fas fa-sun"></i>';
    }
    
    // Notification
    showNotification(message, type = 'success') {
        const notification = this.elements.notification;
        const messageEl = this.elements.notificationMessage;
        const icon = notification.querySelector('.notification-content i');
        
        messageEl.textContent = message;
        
        if (type === 'error') {
            icon.className = 'fas fa-exclamation-circle';
            notification.style.borderColor = '#ff4757';
        } else if (type === 'warning') {
            icon.className = 'fas fa-exclamation-triangle';
            notification.style.borderColor = '#ffa502';
        } else {
            icon.className = 'fas fa-check-circle';
            notification.style.borderColor = '#2ed573';
        }
        
        notification.classList.add('show');
        clearTimeout(this.notificationTimeout);
        this.notificationTimeout = setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
    
    // PWA
    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(() => console.log('Service Worker registered'))
                .catch(err => console.log('Service Worker registration failed:', err));
        }
    }
    
    checkPWAInstall() {
        if (window.matchMedia('(display-mode: standalone)').matches) {
            return;
        }
        
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            this.elements.pwaInstallBtn.style.display = 'block';
        });
        
        window.addEventListener('appinstalled', () => {
            this.elements.pwaInstallBtn.style.display = 'none';
            this.showNotification('Aplikasi berhasil diinstall! 🎉');
        });
    }
    
    async installPWA() {
        if (this.deferredPrompt) {
            this.deferredPrompt.prompt();
            const result = await this.deferredPrompt.userChoice;
            if (result.outcome === 'accepted') {
                this.showNotification('Aplikasi berhasil diinstall! 🎉');
            }
            this.deferredPrompt = null;
            this.elements.pwaInstallBtn.style.display = 'none';
        }
    }
}

// Initialize player
document.addEventListener('DOMContentLoaded', () => {
    const player = new MP3Player();
    window.player = player;
});