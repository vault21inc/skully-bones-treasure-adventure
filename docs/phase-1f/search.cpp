// Offline candidate search. Move a boundary cell to a neighboring island,
// retaining connected layouts with fewer solutions. Dart grades the survivors.
#include <algorithm>
#include <array>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;
using Layout = array<int,64>;
using Placement = array<int,8>;
vector<Placement> placements;
vector<int> neighbors[64];

int countSolutions(const Layout& grid, int limit, Placement& answer) {
    int count=0;
    for (auto& p:placements) {
        int mask=0;
        for(int i:p) mask |= 1 << grid[i];
        if(mask==255) {
            answer=p;
            if(++count>limit) break;
        }
    }
    return count;
}

bool connected(const Layout& grid,int id,int size) {
    int queue[16]={int(find(grid.begin(),grid.end(),id)-grid.begin())};
    uint64_t seen=1ULL<<queue[0];
    int end=1;
    for(int j=0;j<end;j++) for(int i:neighbors[queue[j]]) {
        if(grid[i]!=id || ((seen>>i)&1)) continue;
        seen |= 1ULL<<i;
        queue[end++]=i;
    }
    return end==size;
}

int main(int argc, char** argv) {
    // Preserve the historical searches when no minimum is specified.
    const int minimum = argc > 2 ? stoi(argv[2]) : 3;
    if (minimum < 3 || minimum > 5) return 2;
    const int seeds = argc > 1 ? stoi(argv[1]) : 4000;
    Placement cols={0,1,2,3,4,5,6,7};
    do {
        Placement p;
        bool legal=true;
        for(int r=0;r<8;r++){
            if(r && abs(cols[r]-cols[r-1])==1) legal=false;
            p[r]=r*8+cols[r];
        }
        if(legal) placements.push_back(p);
    } while(next_permutation(cols.begin(),cols.end()));
    for(int i=0;i<64;i++) for(int j=0;j<64;j++)
        if(abs(i/8-j/8)+abs(i%8-j%8)==1) neighbors[i].push_back(j);
    // Optional inclusive lower bound for replaying a published seed.
    const int first = argc > 3 ? stoi(argv[3]) : 1;
    if (first < 1) return 2;
    for(int seed=first;seed<=seeds;seed++){
        mt19937 rng(seed);
        Layout grid;
        for(int i=0;i<64;i++) grid[i]=(i/16)*2+(i%8)/4;
        Placement answer;
        int best=10000;
        for(int step=0;step<1800;step++){
            int i=rng()%64;
            int a=grid[i], b=grid[neighbors[i][rng()%neighbors[i].size()]];
            if(a==b) continue;
            int n=count(grid.begin(),grid.end(),a);
            if(n<=minimum || count(grid.begin(),grid.end(),b)>=15) continue;
            grid[i]=b;
            if(!connected(grid,a,n-1)){grid[i]=a;continue;}
            if(step<350) continue;
            int score=countSolutions(grid,best,answer);
            if(score==1){
                cout<<seed<<" ";
                for(int x:grid) cout<<x;
                cout<<" ";
                for(int j=0;j<8;j++) cout<<(j?",":"")<<answer[j];
                cout<<endl;
                break;
            }
            if(score==0 || score>best) grid[i]=a;
            else best=score;
        }
    }
}
